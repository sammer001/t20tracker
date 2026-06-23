import { describe, it, expect } from "vitest";
import { buildCharacter, type RaceOption, type ClassOption } from "./buildCharacter";

const race: RaceOption = {
  id: "humano", name: "Humano", description: "d", strBonus: 0, dexBonus: 0,
  conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0, flexibleAttrCount: 3,
  restrictedAttrs: [], supplementSource: "Livro Básico",
};
const cls: ClassOption = {
  id: "guerreiro", name: "Guerreiro", description: "d", hitDie: "d10",
  primaryAttribute: "str", initialHp: 20, hpPerLevel: 5, initialMana: 3,
  manaPerLevel: 1, fixedSkills: [], classSkills: [], flexibleSkillChoices: 2,
  initialEquipment: [], supplementSource: "Livro Básico",
};

describe("buildCharacter", () => {
  it("monta personagem com nome aparado, raça e classe nível 1", () => {
    const c = buildCharacter("  Aldric  ", race, cls);
    expect(c.name).toBe("Aldric");
    expect(c.race.id).toBe("humano");
    expect(c.classes[0].class.name).toBe("Guerreiro");
    expect(c.classes[0].classLevel).toBe(1);
    expect(c.maxHp).toBe(20);
  });
});
