// src/lib/character/fromDb.test.ts
import { describe, it, expect } from "vitest";
import { characterFromDbRow, type DbCharacterRow } from "./fromDb";

function mockRow(over: Partial<DbCharacterRow> = {}): DbCharacterRow {
  return {
    id: "c1",
    userId: "u1",
    name: "Thalor",
    level: 1,
    baseStr: 10, baseDex: 10, baseCon: 10, baseInt: 10, baseWis: 10, baseCha: 10,
    currentHp: 20, maxHp: 20,
    notes: {},
    isPublic: false,
    race: {
      id: "r1", name: "Humano", description: "", strBonus: 0, dexBonus: 0, conBonus: 0,
      intBonus: 0, wisBonus: 0, chaBonus: 0, specialAbilities: [], flexibleAttrCount: 3,
      restrictedAttrs: [], supplementSource: "Livro Básico", creatureType: "Humanoide", size: "Médio",
    },
    classes: [
      {
        id: "cc1", classLevel: 1,
        class: {
          // Class.proficiencies no banco é o Json legado {weapons,armors,savingThrows}
          // — o mapper NÃO pode repassar isso pro Character.classes[].class.proficiencies,
          // que o motor de grants espera como string[] (bug: "cls.proficiencies is not
          // iterable" ao carregar uma ficha salva).
          id: "cl1", name: "Guerreiro", description: "", hitDie: "d10", primaryAttribute: "str",
          initialHp: 20, hpPerLevel: 5, initialMana: 3, manaPerLevel: 3,
          fixedSkills: ["Fortitude", "Luta"], classSkills: [], flexibleSkillChoices: 2,
          initialEquipment: [], supplementSource: "Livro Básico",
        } as unknown as DbCharacterRow["classes"][number]["class"] & { proficiencies: object },
      },
    ],
    inventory: [],
    ...over,
  };
}

describe("characterFromDbRow", () => {
  it("proficiencies vem de getClassProficiencyIds(nome), nunca do Json legado do banco", () => {
    const character = characterFromDbRow(mockRow());
    expect(Array.isArray(character.classes[0].class.proficiencies)).toBe(true);
    expect(character.classes[0].class.proficiencies).toEqual([
      "simple-weapons", "martial-weapons", "light-armor", "heavy-armor", "shields",
    ]);
  });

  it("isCaster é derivado por nome (banco não tem essa coluna)", () => {
    const guerreiro = characterFromDbRow(mockRow());
    expect(guerreiro.classes[0].class.isCaster).toBe(false);

    const arcanistaRow = mockRow();
    arcanistaRow.classes[0].class.name = "Arcanista";
    expect(characterFromDbRow(arcanistaRow).classes[0].class.isCaster).toBe(true);
  });

  it("god ausente vira undefined; presente mapeia certo", () => {
    expect(characterFromDbRow(mockRow()).god).toBeUndefined();
    const withGod = mockRow({
      god: {
        id: "g1", name: "Khalmyr", description: "", domain: "Justiça",
        strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0,
        supplementSource: "Livro Básico",
      },
    });
    expect(characterFromDbRow(withGod).god?.name).toBe("Khalmyr");
  });
});
