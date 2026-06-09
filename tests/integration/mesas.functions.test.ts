import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

async function codeFor(mesaId: string): Promise<string> {
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
  return data!.invite_code as string;
}

describe("create_mesa / join_mesa", () => {
  beforeEach(async () => { await cleanMesas(); });

  it("create_mesa makes the caller a mestre member with a unique code", async () => {
    const a = await userClient("a@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    expect(created.error).toBeNull();
    expect((created.data.invite_code as string)).toHaveLength(6);

    const members = await a.client.from("mesa_members").select("*").eq("mesa_id", created.data.id);
    expect(members.data).toHaveLength(1);
    expect(members.data![0].role).toBe("mestre");
  });

  it("join_mesa with a valid code links the chosen character", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const code = await codeFor(created.data.id);
    const charB = await seedCharacter(b.userId);

    const joined = await b.client.rpc("join_mesa", { code, character_id: charB });
    expect(joined.error).toBeNull();
    expect(joined.data.role).toBe("jogador");
    expect(joined.data.character_id).toBe(charB);
  });

  it("join_mesa rejects a character that isn't mine", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const code = await codeFor(created.data.id);
    const charA = await seedCharacter(a.userId); // belongs to A, not B

    const joined = await b.client.rpc("join_mesa", { code, character_id: charA });
    expect(joined.error?.message).toContain("character_not_owned");
  });

  it("join_mesa rejects an invalid code", async () => {
    const b = await userClient("b@test.dev");
    const charB = await seedCharacter(b.userId);
    const joined = await b.client.rpc("join_mesa", { code: "ZZZZZZ", character_id: charB });
    expect(joined.error?.message).toContain("invalid_code");
  });

  it("join_mesa is idempotent (joining twice returns same membership)", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const code = await codeFor(created.data.id);
    const charB = await seedCharacter(b.userId);

    const first = await b.client.rpc("join_mesa", { code, character_id: charB });
    const second = await b.client.rpc("join_mesa", { code, character_id: charB });
    expect(first.data.id).toBe(second.data.id);
  });

  it("join_mesa refuses an archived mesa", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const code = await codeFor(created.data.id);
    await a.client.from("mesas").update({ status: "archived" }).eq("id", created.data.id);
    const charB = await seedCharacter(b.userId);

    const joined = await b.client.rpc("join_mesa", { code, character_id: charB });
    expect(joined.error?.message).toContain("mesa_archived");
  });
});
