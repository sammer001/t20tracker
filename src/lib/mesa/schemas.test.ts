import { describe, it, expect } from "vitest";
import { CreateMesaSchema, JoinMesaSchema } from "./schemas";

describe("mesa input schemas", () => {
  it("accepts a valid mesa name", () => {
    expect(CreateMesaSchema.safeParse({ name: "Aventura" }).success).toBe(true);
  });

  it("rejects an empty mesa name", () => {
    expect(CreateMesaSchema.safeParse({ name: "" }).success).toBe(false);
  });

  it("accepts a 6-char code + uuid character id", () => {
    const r = JoinMesaSchema.safeParse({
      code: "X7K2Q9",
      characterId: "11111111-1111-1111-1111-111111111111",
    });
    expect(r.success).toBe(true);
  });

  it("rejects a code of the wrong length", () => {
    expect(
      JoinMesaSchema.safeParse({ code: "ABC", characterId: "11111111-1111-1111-1111-111111111111" }).success
    ).toBe(false);
  });
});
