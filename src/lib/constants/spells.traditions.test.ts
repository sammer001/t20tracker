import { describe, it, expect } from "vitest";
import { SPELLS } from "./spells";

describe("catálogo de magias — etiqueta de tradição", () => {
  it("toda magia tem tradition válida (arcana | divina | ambas)", () => {
    const valid = new Set(["arcana", "divina", "ambas"]);
    const missing = SPELLS.filter((s) => !valid.has((s as { tradition?: string }).tradition ?? ""));
    expect(missing.map((s) => s.id)).toEqual([]);
  });
});
