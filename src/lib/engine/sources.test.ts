import { describe, it, expect } from "vitest";
import { classGrants, originGrants, creationItemGrants, deriveCharacter, type DeriveInput } from "./character";
import { ORIGIN_BY_ID } from "../constants/origins";
import type { Class } from "../../types/index";

function input(over: Partial<DeriveInput> = {}): DeriveInput {
  return {
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1, pmClasses: [], pmAttr: "int", grants: [], resolvedChoices: {},
    trainedSkills: new Set(), inventory: [], tibares: 0, hasMochila: false,
    equippedArmor: null, equippedShield: null, size: "Médio", ...over,
  };
}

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

  // Livro: "Você pode lançar magias DIVINAS de 1º círculo que pertençam a essas
  // escolas" (e o resumo da classe: "3 escolas divinas à escolha"). O acesso do
  // druida a magia arcana existe, mas vem por PODER (Aspectos das estações,
  // Segredos da Natureza) — uma magia por vez, não a lista inteira.
  it("Druida emite o choice só com a tradição divina", () => {
    const grants = classGrants(mockClass("Druida"));
    const choice = grants.find((g) => g.type === "choice" && g.choiceId === "druida-escolas");
    if (choice?.type !== "choice") throw new Error("choice ausente");
    expect(choice.options.every(
      (o) => o.type === "spellAccess" && o.traditions.length === 1 && o.traditions[0] === "divina"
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

describe("creationItemGrants", () => {
  it("emite os grants do item de criação (ou [] se ausente)", () => {
    const def = {
      name: "Cão", category: "companion", weight: 0, price: "—",
      equipSlot: "companion", description: "",
      grants: [{ type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" }],
    } as unknown as import("../constants/items").CreationItemDef;
    expect(creationItemGrants(def)).toHaveLength(1);
    expect(creationItemGrants({ name: "X" } as unknown as import("../constants/items").CreationItemDef)).toEqual([]);
  });
});

describe("Guarda — arma marcial via item query", () => {
  it("emite um choice de item marcial (guarda:arma-marcial) e NÃO o item string inerte", () => {
    const grants = originGrants(ORIGIN_BY_ID["guarda"]);
    const armaChoice = grants.find(
      (g) => g.type === "choice" && g.choiceId === "guarda:arma-marcial"
    ) as Extract<import("../../types/grants").Grant, { type: "choice" }> | undefined;
    expect(armaChoice).toBeDefined();
    expect(armaChoice!.query).toEqual({ entity: "item", category: ["weapon"], weaponCategory: "marcial" });
    // a string abstrata "Uma arma marcial" não deve mais virar grant de item
    const itemGrantIds = grants.filter((g) => g.type === "item").map((g) => (g as { itemId: string }).itemId);
    expect(itemGrantIds).not.toContain("Uma arma marcial");
  });
});

describe("companions via item query", () => {
  it("Amigo dos Animais escolhe companheiro via query (companion/mount, animal_basico)", () => {
    const grants = originGrants(ORIGIN_BY_ID["amigo-dos-animais"]);
    const choice = grants.find(
      (g) => g.type === "choice" && g.choiceId === "amigo-dos-animais:item-inicial"
    ) as Extract<import("../../types/grants").Grant, { type: "choice" }> | undefined;
    expect(choice).toBeDefined();
    expect(choice!.query).toEqual({ entity: "item", category: ["companion", "mount"], tags: ["animal_basico"] });
    expect(choice!.options).toEqual([]);
  });
  it("Fazendeiro escolhe animal de carga via query (mount, montaria_basica)", () => {
    const grants = originGrants(ORIGIN_BY_ID["fazendeiro"]);
    const choice = grants.find(
      (g) => g.type === "choice" && g.choiceId === "fazendeiro:animal"
    ) as Extract<import("../../types/grants").Grant, { type: "choice" }> | undefined;
    expect(choice).toBeDefined();
    expect(choice!.query).toEqual({ entity: "item", category: ["mount"], tags: ["montaria_basica"] });
    // a string abstrata "Animal de carga..." não deve mais virar item grant
    const itemIds = grants.filter((g) => g.type === "item").map((g) => (g as { itemId: string }).itemId);
    expect(itemIds.some((id) => id.startsWith("Animal de carga"))).toBe(false);
  });
});

describe("choice de origem (2 benefícios) — não reaparece pendente depois de resolvido", () => {
  it("Acólito com os 2 benefícios já escolhidos como perícias (Cura + Religião) some de pendingChoices", () => {
    const origin = ORIGIN_BY_ID["acolito"];
    const grants = originGrants(origin);
    const resolvedChoices = {
      "acolito:beneficios": [
        { type: "skill" as const, skill: "Cura" },
        { type: "skill" as const, skill: "Religião" },
      ],
    };
    const d = deriveCharacter(input({ grants, resolvedChoices }));
    expect(d.pendingChoices.some((p) => p.choiceId === "acolito:beneficios")).toBe(false);
  });

  it("Acólito com só 1 dos 2 benefícios escolhido CONTINUA pendente (regressão: gate de pick real)", () => {
    const origin = ORIGIN_BY_ID["acolito"];
    const grants = originGrants(origin);
    const resolvedChoices = {
      "acolito:beneficios": [{ type: "skill" as const, skill: "Cura" }],
    };
    const d = deriveCharacter(input({ grants, resolvedChoices }));
    const pending = d.pendingChoices.find((p) => p.choiceId === "acolito:beneficios");
    expect(pending).toBeDefined();
    expect(pending!.remaining).toBe(1);
  });
});
