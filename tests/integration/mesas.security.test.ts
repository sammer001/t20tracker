import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

async function codeFor(mesaId: string): Promise<string> {
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
  return data!.invite_code as string;
}

async function memberRow(mesaId: string, userId: string) {
  const { data } = await admin
    .from("mesa_members")
    .select("id, role, character_id")
    .eq("mesa_id", mesaId)
    .eq("user_id", userId)
    .maybeSingle();
  return data as { id: string; role: string; character_id: string | null } | null;
}

// These tests prove the "trava de seguranca" (character ownership + no self-join /
// self-escalation) is enforced at the data layer, not only inside join_mesa.
// Every membership write must go through a SECURITY DEFINER function; the Data API
// must not be able to insert or update mesa_members rows directly.
describe("security: mesa_members direct-write lockdown", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("rejects a direct mesa_members insert that claims a character the caller does not own", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = created.data.id as string;
    const charA = await seedCharacter(a.userId); // belongs to A, not B

    // B tries to join directly, hijacking A's character_id.
    const ins = await b.client.from("mesa_members").insert({
      mesa_id: mesaId,
      user_id: b.userId,
      role: "jogador",
      character_id: charA,
    });

    expect(ins.error).not.toBeNull();
    expect(await memberRow(mesaId, b.userId)).toBeNull();
  });

  it("makes direct membership inserts impossible — joining must go through join_mesa (no code, archived mesa, own character)", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = created.data.id as string;
    // Archived: even the legitimate join_mesa path would refuse this mesa.
    await a.client.from("mesas").update({ status: "archived" }).eq("id", mesaId);
    const charB = await seedCharacter(b.userId); // B's OWN character

    // Most permissive case under the old policy: own user_id + own character.
    const ins = await b.client.from("mesa_members").insert({
      mesa_id: mesaId,
      user_id: b.userId,
      role: "jogador",
      character_id: charB,
    });

    expect(ins.error).not.toBeNull();
    expect(await memberRow(mesaId, b.userId)).toBeNull();
  });

  it("rejects a self-update that repoints character_id at a character the caller does not own", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = created.data.id as string;
    const code = await codeFor(mesaId);
    const charB = await seedCharacter(b.userId);
    const charA = await seedCharacter(a.userId); // not B's
    await b.client.rpc("join_mesa", { code, character_id: charB }); // legit member

    const upd = await b.client
      .from("mesa_members")
      .update({ character_id: charA })
      .eq("mesa_id", mesaId)
      .eq("user_id", b.userId);

    expect(upd.error).not.toBeNull();
    expect((await memberRow(mesaId, b.userId))?.character_id).toBe(charB); // unchanged
  });

  it("rejects self-escalation of role from jogador to mestre via a direct update", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = created.data.id as string;
    const code = await codeFor(mesaId);
    const charB = await seedCharacter(b.userId);
    await b.client.rpc("join_mesa", { code, character_id: charB });

    const upd = await b.client
      .from("mesa_members")
      .update({ role: "mestre" })
      .eq("mesa_id", mesaId)
      .eq("user_id", b.userId);

    expect(upd.error).not.toBeNull();
    expect((await memberRow(mesaId, b.userId))?.role).toBe("jogador"); // unchanged
  });
});

// The sanctioned change-character flow. This is where character-ownership is
// actually exercised through an allowed write path.
describe("security: set_my_character (sanctioned change-character flow)", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("lets a member switch to another character they own", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = created.data.id as string;
    const code = await codeFor(mesaId);
    const char1 = await seedCharacter(b.userId);
    const char2 = await seedCharacter(b.userId);
    await b.client.rpc("join_mesa", { code, character_id: char1 });

    const res = await b.client.rpc("set_my_character", { _mesa_id: mesaId, _character_id: char2 });

    expect(res.error).toBeNull();
    expect((await memberRow(mesaId, b.userId))?.character_id).toBe(char2);
  });

  it("refuses to switch to a character the member does not own", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = created.data.id as string;
    const code = await codeFor(mesaId);
    const charB = await seedCharacter(b.userId);
    const charA = await seedCharacter(a.userId); // not B's
    await b.client.rpc("join_mesa", { code, character_id: charB });

    const res = await b.client.rpc("set_my_character", { _mesa_id: mesaId, _character_id: charA });

    expect(res.error?.message).toContain("character_not_owned");
    expect((await memberRow(mesaId, b.userId))?.character_id).toBe(charB); // unchanged
  });

  it("refuses when the caller is not a member of the mesa", async () => {
    const a = await userClient("a@test.dev");
    const c = await userClient("c@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = created.data.id as string;
    const charC = await seedCharacter(c.userId);

    const res = await c.client.rpc("set_my_character", { _mesa_id: mesaId, _character_id: charC });

    expect(res.error?.message).toContain("not_a_member");
  });
});
