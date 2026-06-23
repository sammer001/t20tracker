import { describe, it, expect } from "vitest";
import { COMPANIONS } from "./companions";
import { CREATION_ITEMS } from "./items";
import { SKILLS } from "./skills";

describe("COMPANIONS", () => {
  it("toda entrada tem category companion/mount/vehicle e equipSlot correspondente", () => {
    for (const [, def] of Object.entries(COMPANIONS)) {
      expect(["companion", "mount", "vehicle"]).toContain(def.category);
      expect(def.equipSlot).toBe(def.category);
      expect(def.weight).toBe(0); // não pesam na carga pessoal
    }
  });
  it("é mesclado em CREATION_ITEMS (lookups existentes seguem válidos)", () => {
    const firstId = Object.keys(COMPANIONS)[0];
    expect(CREATION_ITEMS[firstId]).toBe(COMPANIONS[firstId]);
  });

  it("todo skillBonus de companion referencia uma perícia real", () => {
    const skillNames = new Set(SKILLS.map((s) => s.name));
    for (const def of Object.values(COMPANIONS)) {
      for (const g of def.grants ?? []) {
        if (g.type === "skillBonus") {
          expect(skillNames.has(g.skill)).toBe(true);
        }
      }
    }
  });
});
