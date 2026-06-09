import { describe, it, expect, beforeEach } from "vitest";
import { userClient, cleanMesas } from "./helpers";

describe("RLS: mesa isolation between users", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("user B cannot SELECT user A's mesa", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");

    const created = await a.client.rpc("create_mesa", { name: "Mesa do A" });
    expect(created.error).toBeNull();
    const mesaId = created.data.id as string;

    const asB = await b.client.from("mesas").select("*").eq("id", mesaId);
    expect(asB.data ?? []).toHaveLength(0); // RLS hides it
  });

  it("non-member cannot read mesa_members of a mesa", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");

    const created = await a.client.rpc("create_mesa", { name: "Mesa do A" });
    const mesaId = created.data.id as string;

    const asB = await b.client.from("mesa_members").select("*").eq("mesa_id", mesaId);
    expect(asB.data ?? []).toHaveLength(0);
  });
});
