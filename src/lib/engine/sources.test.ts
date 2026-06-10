import { describe, it, expect } from "vitest";
import { classGrants } from "./sources";
import type { Class } from "../../types/index";

// Classe mínima estrutural (mesmo padrão de factories do projeto).
function mockClass(name: string): Class {
  return {
    id: "c",
    name,
    description: "",
    hitDie: "d8",
    primaryAttribute: "cha",
    proficiencies: [],
    levelFeatures: {},
    initialHp: 12, hpPerLevel: 3, initialMana: 3, manaPerLevel: 3,
    fixedSkills: [], classSkills: [], flexibleSkillChoices: 0, initialEquipment: [],
    supplementSource: "Livro Básico",
    isCaster: true,
  } as unknown as Class;
}

describe("classGrants — spellAccess", () => {
  it("Bardo emite um choice de 3 escolas com options spellAccess arcanas", () => {
    const grants = classGrants(mockClass("Bardo"));
    const choice = grants.find((g) => g.type === "choice" && g.choiceId === "bardo-escolas");
    expect(choice).toBeDefined();
    if (choice?.type !== "choice") throw new Error("unreachable");
    expect(choice.pick).toBe(3);
    expect(choice.options).toHaveLength(8); // ALL_SCHOOLS
    expect(choice.options.every(
      (o) => o.type === "spellAccess" && o.traditions.length === 1 && o.traditions[0] === "arcana"
    )).toBe(true);
  });

  it("Druida emite o choice com traditions arcana+divina", () => {
    const grants = classGrants(mockClass("Druida"));
    const choice = grants.find((g) => g.type === "choice" && g.choiceId === "druida-escolas");
    if (choice?.type !== "choice") throw new Error("choice ausente");
    expect(choice.options.every(
      (o) => o.type === "spellAccess" &&
        o.traditions.includes("arcana") && o.traditions.includes("divina")
    )).toBe(true);
  });

  it("Clérigo emite spellAccess divina direto (todas as escolas)", () => {
    const grants = classGrants(mockClass("Clérigo"));
    const acc = grants.find((g) => g.type === "spellAccess");
    expect(acc).toEqual({ type: "spellAccess", traditions: ["divina"] });
  });

  it("Arcanista emite spellAccess arcana direto", () => {
    const grants = classGrants(mockClass("Arcanista"));
    const acc = grants.find((g) => g.type === "spellAccess");
    expect(acc).toEqual({ type: "spellAccess", traditions: ["arcana"] });
  });

  it("classe não-conjuradora não emite spellAccess", () => {
    const grants = classGrants(mockClass("Guerreiro"));
    expect(grants.some((g) => g.type === "spellAccess")).toBe(false);
  });
});
