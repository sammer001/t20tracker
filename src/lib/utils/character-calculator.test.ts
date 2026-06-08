// ============================================================
// TESTES — Calculadora de personagem (stats puros T20)
// ============================================================
//
// Cobre o gap "Character Derivation Pipeline Untested" (High) do CONCERNS.md:
// base → atributos finais → modificadores → CA / HP / proficiência / ataque.

import { describe, it, expect } from "vitest";
import {
  getModifier,
  getProficiencyBonus,
  calculateEquippedItemBonuses,
  calculateFinalAttributes,
  calculateArmorClass,
  calculateMaxHp,
  computeCharacterStats,
} from "./character-calculator";
import type { Character, Race, InventoryItem, Item } from "../../types";

// ─── Factories de mock (campos mínimos; strict:false no projeto) ──
const ZERO_ATTRS = { strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0 };

function mockRace(over: Partial<Race> = {}): Race {
  return { id: "r", name: "Humano", ...ZERO_ATTRS, ...over } as unknown as Race;
}

function mockItem(over: Partial<Item> = {}): Item {
  return {
    id: "i",
    name: "Item",
    itemType: "gear",
    acBonus: 0,
    ...ZERO_ATTRS,
    ...over,
  } as unknown as Item;
}

function inv(item: Item, isEquipped: boolean): InventoryItem {
  return { item, isEquipped, quantity: 1 } as unknown as InventoryItem;
}

function mockCharacter(over: Partial<Character> = {}): Character {
  return {
    id: "c",
    name: "Teste",
    baseStr: 10,
    baseDex: 10,
    baseCon: 10,
    baseInt: 10,
    baseWis: 10,
    baseCha: 10,
    level: 1,
    race: mockRace(),
    classes: [],
    inventory: [],
    ...over,
  } as unknown as Character;
}

// ─── getModifier ────────────────────────────────────────────────
describe("getModifier", () => {
  it("regra T20/D&D floor((attr-10)/2)", () => {
    expect(getModifier(10)).toBe(0);
    expect(getModifier(12)).toBe(1);
    expect(getModifier(8)).toBe(-1);
  });
  it("trata limites e ímpares (arredonda para baixo)", () => {
    expect(getModifier(1)).toBe(-5);
    expect(getModifier(20)).toBe(5);
    expect(getModifier(7)).toBe(-2); // floor(-3/2) = -2
    expect(getModifier(15)).toBe(2); // floor(5/2) = 2
  });
});

// ─── getProficiencyBonus ────────────────────────────────────────
describe("getProficiencyBonus", () => {
  it("segue os degraus da tabela T20", () => {
    expect(getProficiencyBonus(1)).toBe(2);
    expect(getProficiencyBonus(5)).toBe(3);
    expect(getProficiencyBonus(9)).toBe(4);
    expect(getProficiencyBonus(13)).toBe(5);
    expect(getProficiencyBonus(17)).toBe(6);
  });
  it("faz clamp de níveis fora de 1..20", () => {
    expect(getProficiencyBonus(0)).toBe(2);
    expect(getProficiencyBonus(99)).toBe(6);
  });
});

// ─── Bônus de itens equipados ───────────────────────────────────
describe("calculateEquippedItemBonuses", () => {
  it("soma APENAS itens equipados", () => {
    const inventory = [
      inv(mockItem({ strBonus: 2 }), true),
      inv(mockItem({ strBonus: 5 }), false), // não equipado: ignorado
      inv(mockItem({ dexBonus: 1 }), true),
    ];
    const b = calculateEquippedItemBonuses(inventory);
    expect(b.str).toBe(2);
    expect(b.dex).toBe(1);
  });
  it("retorna zeros sem itens equipados", () => {
    expect(calculateEquippedItemBonuses([])).toEqual({
      str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0,
    });
  });
});

// ─── Atributos finais ───────────────────────────────────────────
describe("calculateFinalAttributes", () => {
  it("soma base + raça + itens equipados", () => {
    const char = mockCharacter({
      baseStr: 14,
      race: mockRace({ strBonus: 2 }),
      inventory: [inv(mockItem({ strBonus: 1 }), true)],
    });
    expect(calculateFinalAttributes(char).str).toBe(17); // 14 + 2 + 1
  });
});

// ─── Classe de Armadura ─────────────────────────────────────────
describe("calculateArmorClass", () => {
  it("sem armadura: 10 + mod Dex", () => {
    const attrs = { str: 10, dex: 16, con: 10, int: 10, wis: 10, cha: 10 };
    expect(calculateArmorClass(attrs, [])).toBe(13); // 10 + 3
  });
  it("com armadura: 10 + acBonus da armadura + mod Dex", () => {
    const attrs = { str: 10, dex: 14, con: 10, int: 10, wis: 10, cha: 10 };
    const inventory = [inv(mockItem({ itemType: "armor", acBonus: 5 }), true)];
    expect(calculateArmorClass(attrs, inventory)).toBe(17); // 10 + 5 + 2
  });
  it("soma acBonus de itens não-armadura equipados (ex.: amuleto/escudo)", () => {
    const attrs = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
    const inventory = [
      inv(mockItem({ itemType: "armor", acBonus: 5 }), true),
      inv(mockItem({ itemType: "accessory", acBonus: 2 }), true),
    ];
    expect(calculateArmorClass(attrs, inventory)).toBe(17); // 10 + 5 + 0(dex) + 2
  });
});

// ─── HP máximo ──────────────────────────────────────────────────
describe("calculateMaxHp", () => {
  it("sem classe: 8 + mod Con", () => {
    expect(calculateMaxHp(mockCharacter(), 2)).toBe(10);
  });
  it("nível 1: dado de vida máximo + mod Con", () => {
    const char = mockCharacter({
      level: 1,
      classes: [{ class: { hitDie: "d10" }, classLevel: 1 }] as unknown as Character["classes"],
    });
    expect(calculateMaxHp(char, 2)).toBe(12); // 10 + 2
  });
  it("níveis seguintes usam média (ceil(HD/2)+1) + mod Con", () => {
    const char = mockCharacter({
      level: 3,
      classes: [{ class: { hitDie: "d10" }, classLevel: 3 }] as unknown as Character["classes"],
    });
    // nível 1: 10+2=12 ; níveis 2-3: (ceil(10/2)+1 + 2) × 2 = (6+2)×2 = 16 → 28
    expect(calculateMaxHp(char, 2)).toBe(28);
  });
});

// ─── Integração: computeCharacterStats ──────────────────────────
describe("computeCharacterStats", () => {
  it("integra atributos, modificadores, CA, iniciativa e ataque", () => {
    const char = mockCharacter({
      baseStr: 16,
      baseDex: 14,
      level: 5,
      classes: [{ class: { hitDie: "d10", primaryAttribute: "str" }, classLevel: 5 }] as unknown as Character["classes"],
    });
    const stats = computeCharacterStats(char);

    expect(stats.modifiers.str).toBe(3);
    expect(stats.proficiencyBonus).toBe(3); // nível 5
    expect(stats.initiative).toBe(2); // mod Dex
    expect(stats.speed).toBe(9);
    // ataque = proficiência (3) + mod do atributo primário (str +3) = 6
    expect(stats.attackBonus).toBe(6);
  });

  it("usa 'str' como atributo de ataque padrão quando não há classe", () => {
    const stats = computeCharacterStats(mockCharacter({ baseStr: 12 }));
    expect(stats.attackBonus).toBe(getProficiencyBonus(1) + getModifier(12));
  });
});
