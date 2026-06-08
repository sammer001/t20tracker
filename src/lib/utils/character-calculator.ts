// ============================================================
// MOTOR DE CÁLCULO DE ATRIBUTOS — Tormenta20
//
// Este módulo é o coração do sistema. Toda lógica de cálculo
// de stats é pura (sem side effects) para fácil testabilidade.
// O hook useCharacterStats chama essas funções reativas.
// ============================================================

import type {
  Character,
  CharacterStats,
  Attributes,
  AttributeKey,
  BonusBreakdown,
  InventoryItem,
  Race,
} from "../../types";
import { T20_LEVEL_TABLE } from "../../types";

// ─── Modificador de atributo (regra T20/D&D: piso((attr-10)/2)) ─
export function getModifier(attributeValue: number): number {
  return Math.floor((attributeValue - 10) / 2);
}

// ─── Calcula atributos finais somando base + raça + itens equipados ─
export function calculateFinalAttributes(character: Character): Attributes {
  const { race, inventory } = character;

  const base: Attributes = {
    str: character.baseStr,
    dex: character.baseDex,
    con: character.baseCon,
    int: character.baseInt,
    wis: character.baseWis,
    cha: character.baseCha,
  };

  // Bônus de raça
  const raceBonus: Attributes = {
    str: race.strBonus,
    dex: race.dexBonus,
    con: race.conBonus,
    int: race.intBonus,
    wis: race.wisBonus,
    cha: race.chaBonus,
  };

  // Bônus de itens EQUIPADOS
  const itemBonus = calculateEquippedItemBonuses(inventory);

  const keys: AttributeKey[] = ["str", "dex", "con", "int", "wis", "cha"];
  const final = {} as Attributes;
  for (const key of keys) {
    final[key] = base[key] + raceBonus[key] + itemBonus[key];
  }

  return final;
}

// ─── Soma bônus de todos os itens atualmente equipados ─────
export function calculateEquippedItemBonuses(
  inventory: InventoryItem[]
): Attributes {
  const bonus: Attributes = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  const equipped = inventory.filter((inv) => inv.isEquipped);

  for (const invItem of equipped) {
    const item = invItem.item;
    bonus.str += item.strBonus;
    bonus.dex += item.dexBonus;
    bonus.con += item.conBonus;
    bonus.int += item.intBonus;
    bonus.wis += item.wisBonus;
    bonus.cha += item.chaBonus;
  }

  return bonus;
}

// ─── Calcula bônus de proficiência pelo nível (tabela T20) ──
export function getProficiencyBonus(totalLevel: number): number {
  const clamped = Math.max(1, Math.min(20, totalLevel));
  return T20_LEVEL_TABLE[clamped]?.proficiencyBonus ?? 2;
}

// ─── Calcula Classe de Armadura ─────────────────────────────
// T20: CA base = 10 + mod Dex. Armaduras substituem (não somam) o base.
export function calculateArmorClass(
  attributes: Attributes,
  inventory: InventoryItem[]
): number {
  const dexMod = getModifier(attributes.dex);
  const equippedArmor = inventory.find(
    (inv) => inv.isEquipped && inv.item.itemType === "armor"
  );

  let ac: number;
  if (equippedArmor) {
    // Armadura fornece base de CA fixo + bônus de outros itens
    const armorBase = 10 + equippedArmor.item.acBonus;
    const otherAcBonus = inventory
      .filter(
        (inv) =>
          inv.isEquipped &&
          inv.item.itemType !== "armor" &&
          inv.item.acBonus > 0
      )
      .reduce((sum, inv) => sum + inv.item.acBonus, 0);
    // Armaduras leves: dex completo | médias: dex máx +2 | pesadas: sem dex
    // Simplificado: usa dexMod (a categoria seria controlada por item.properties)
    ac = armorBase + dexMod + otherAcBonus;
  } else {
    // Sem armadura: 10 + mod Dex
    ac = 10 + dexMod;
  }

  return ac;
}

// ─── Calcula HP máximo ───────────────────────────────────────
// T20: Nível 1 = HD máximo. Níveis seguintes = média do HD + mod Con.
export function calculateMaxHp(
  character: Character,
  conModifier: number
): number {
  if (character.classes.length === 0) return 8 + conModifier;

  let totalHp = 0;
  const sortedClasses = [...character.classes].sort(
    (a, b) => b.classLevel - a.classLevel
  );

  // Primeira classe: nível 1 = dado máximo, restante = média arredondada para cima
  const primaryClass = sortedClasses[0];
  const hitDieMax = parseInt(primaryClass.class.hitDie.replace("d", ""));
  totalHp += hitDieMax + conModifier; // nível 1

  const remainingLevels = character.level - 1;
  const avgRoll = Math.ceil(hitDieMax / 2) + 1;
  totalHp += (avgRoll + conModifier) * remainingLevels;

  return Math.max(1, totalHp);
}

// ─── Função principal: compila todos os stats do personagem ─
export function computeCharacterStats(character: Character): CharacterStats {
  const finalAttributes = calculateFinalAttributes(character);
  const modifiers: Attributes = {
    str: getModifier(finalAttributes.str),
    dex: getModifier(finalAttributes.dex),
    con: getModifier(finalAttributes.con),
    int: getModifier(finalAttributes.int),
    wis: getModifier(finalAttributes.wis),
    cha: getModifier(finalAttributes.cha),
  };

  const proficiencyBonus = getProficiencyBonus(character.level);
  const armorClass = calculateArmorClass(finalAttributes, character.inventory);
  const calculatedMaxHp = calculateMaxHp(character, modifiers.con);

  // Bônus de ataque: proficiência + modificador do atributo principal da classe
  const primaryClass = character.classes[0]?.class;
  const primaryAttr = primaryClass?.primaryAttribute ?? "str";
  const attackBonus = proficiencyBonus + modifiers[primaryAttr];

  // Breakdown para UI mostrar origem dos bônus
  const bonusBreakdown: BonusBreakdown = {
    fromRace: {
      str: character.race.strBonus,
      dex: character.race.dexBonus,
      con: character.race.conBonus,
      int: character.race.intBonus,
      wis: character.race.wisBonus,
      cha: character.race.chaBonus,
    },
    fromItems: calculateEquippedItemBonuses(character.inventory),
    fromLevel: { proficiencyBonus },
  };

  return {
    attributes: finalAttributes,
    modifiers,
    proficiencyBonus,
    armorClass,
    initiative: modifiers.dex,
    speed: 9, // 9m base, modificado por raça via specialAbilities
    calculatedMaxHp,
    attackBonus,
    bonusBreakdown,
  };
}
