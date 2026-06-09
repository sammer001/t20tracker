import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

async function codeFor(mesaId: string): Promise<string> {
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
  return data!.invite_code as string;
}

describe("get_mesa_roster", () => {
  beforeEach(async () => { await cleanMesas(); });

  it("returns members with basic character info to a member", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = created.data.id as string;
    const code = await codeFor(mesaId);
    const charB = await seedCharacter(b.userId);
    await b.client.rpc("join_mesa", { code, character_id: charB });

    const roster = await a.client.rpc("get_mesa_roster", { _mesa_id: mesaId });
    expect(roster.error).toBeNull();
    const rows = roster.data as Array<Record<string, unknown>>;
    expect(rows.length).toBe(2); // mestre + jogador

    const jogador = rows.find((r) => r.role === "jogador")!;
    expect(jogador.character_name).toBe("Hero");
    expect(jogador.level).toBe(1);
    // basic columns only — no sensitive sheet fields leak
    expect(Object.keys(jogador).sort()).toEqual(
      ["character_id", "character_name", "class_name", "display_name", "level", "role", "user_id"]
    );
  });

  it("denies the roster to a non-member", async () => {
    const a = await userClient("a@test.dev");
    const c = await userClient("c@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });

    const roster = await c.client.rpc("get_mesa_roster", { _mesa_id: created.data.id });
    expect(roster.error?.message).toContain("not_a_member");
  });
});
