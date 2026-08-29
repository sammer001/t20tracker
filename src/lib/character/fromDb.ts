// src/lib/character/fromDb.ts
// ============================================================
// LINHA DO BANCO → Character — mesma derivação de buildCharacter.ts
// ============================================================
// Class.proficiencies no banco é um Json legado ({weapons,armors,
// savingThrows}), não a lista de proficiencyIds que o motor de grants
// espera (classGrants itera `cls.proficiencies` como string[]). A ÚNICA
// fonte real de proficiencyIds é getClassProficiencyIds(cls.name), a mesma
// usada na criação — cru do Prisma quebra classGrants com "not iterable".
// isCaster/levelFeatures têm o mesmo problema: não existem no banco, só no
// catálogo estático, por nome.

import { getClassProficiencyIds } from "../constants/proficiencies";
import { isSpellcaster } from "../constants/spellBudget";
import type { AttributeKey, Character, CreatureType, SizeCategory, InventoryItem } from "../../types/index";

// Shape mínima que este mapper precisa do resultado do Prisma — evita
// depender do client gerado (que pode estar desatualizado no ambiente) só
// pra um tipo estrutural.
export interface DbCharacterRow {
  id: string;
  userId: string;
  name: string;
  level: number;
  baseStr: number; baseDex: number; baseCon: number;
  baseInt: number; baseWis: number; baseCha: number;
  currentHp: number; maxHp: number;
  currentPm?: number | null; maxPm?: number;
  avatarUrl?: string | null;
  notes: unknown;
  isPublic: boolean;
  race: {
    id: string; name: string; description: string;
    strBonus: number; dexBonus: number; conBonus: number;
    intBonus: number; wisBonus: number; chaBonus: number;
    specialAbilities: unknown;
    flexibleAttrCount: number;
    restrictedAttrs: string[];
    supplementSource: string;
    creatureType: string;
    size: string;
  };
  god?: {
    id: string; name: string; description: string; domain: string;
    strBonus: number; dexBonus: number; conBonus: number;
    intBonus: number; wisBonus: number; chaBonus: number;
    divinePower?: string | null;
    supplementSource: string;
  } | null;
  classes: {
    id: string; classLevel: number;
    class: {
      id: string; name: string; description: string; hitDie: string;
      primaryAttribute: string;
      initialHp: number; hpPerLevel: number; initialMana: number; manaPerLevel: number;
      fixedSkills: string[]; classSkills: string[]; flexibleSkillChoices: number;
      initialEquipment: string[]; supplementSource: string;
    };
  }[];
  inventory: {
    id: string; quantity: number; isEquipped: boolean; equippedSlot?: string | null;
    item: {
      id: string; name: string; description: string; itemType: string;
      equipmentSlot?: string | null;
      strBonus: number; dexBonus: number; conBonus: number;
      intBonus: number; wisBonus: number; chaBonus: number;
      acBonus: number; attackBonus: number; damageDice?: string | null;
      properties: unknown; supplementSource: string;
    };
  }[];
}

export function characterFromDbRow(row: DbCharacterRow): Character {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    level: row.level,
    race: {
      id: row.race.id,
      name: row.race.name,
      description: row.race.description,
      strBonus: row.race.strBonus,
      dexBonus: row.race.dexBonus,
      conBonus: row.race.conBonus,
      intBonus: row.race.intBonus,
      wisBonus: row.race.wisBonus,
      chaBonus: row.race.chaBonus,
      specialAbilities: (row.race.specialAbilities as Character["race"]["specialAbilities"]) ?? [],
      flexibleAttrCount: row.race.flexibleAttrCount,
      restrictedAttrs: row.race.restrictedAttrs as AttributeKey[],
      supplementSource: row.race.supplementSource,
      creatureType: row.race.creatureType as CreatureType,
      size: row.race.size as SizeCategory,
    },
    classes: row.classes.map((cc) => ({
      id: cc.id,
      classLevel: cc.classLevel,
      class: {
        id: cc.class.id,
        name: cc.class.name,
        description: cc.class.description,
        hitDie: cc.class.hitDie,
        primaryAttribute: cc.class.primaryAttribute as AttributeKey,
        // Deliberadamente NÃO usa cc.class.proficiencies (Json legado do
        // banco) — mesma derivação por nome que buildCharacter.ts usa.
        proficiencies: getClassProficiencyIds(cc.class.name),
        levelFeatures: { 1: [] },
        initialHp: cc.class.initialHp,
        hpPerLevel: cc.class.hpPerLevel,
        initialMana: cc.class.initialMana,
        manaPerLevel: cc.class.manaPerLevel,
        fixedSkills: cc.class.fixedSkills,
        classSkills: cc.class.classSkills,
        flexibleSkillChoices: cc.class.flexibleSkillChoices,
        initialEquipment: cc.class.initialEquipment,
        supplementSource: cc.class.supplementSource,
        isCaster: isSpellcaster(cc.class.name),
      },
    })),
    god: row.god
      ? {
          id: row.god.id,
          name: row.god.name,
          description: row.god.description,
          domain: row.god.domain,
          strBonus: row.god.strBonus,
          dexBonus: row.god.dexBonus,
          conBonus: row.god.conBonus,
          intBonus: row.god.intBonus,
          wisBonus: row.god.wisBonus,
          chaBonus: row.god.chaBonus,
          divinePower: row.god.divinePower ?? undefined,
          supplementSource: row.god.supplementSource,
        }
      : undefined,
    baseStr: row.baseStr,
    baseDex: row.baseDex,
    baseCon: row.baseCon,
    baseInt: row.baseInt,
    baseWis: row.baseWis,
    baseCha: row.baseCha,
    currentHp: row.currentHp,
    maxHp: row.maxHp,
    currentPm: row.currentPm ?? null,
    maxPm: row.maxPm ?? 0,
    avatarUrl: row.avatarUrl ?? undefined,
    inventory: row.inventory.map((inv) => ({
      id: inv.id,
      quantity: inv.quantity,
      isEquipped: inv.isEquipped,
      equippedSlot: (inv.equippedSlot ?? undefined) as InventoryItem["equippedSlot"],
      item: {
        id: inv.item.id,
        name: inv.item.name,
        description: inv.item.description,
        itemType: inv.item.itemType as InventoryItem["item"]["itemType"],
        equipmentSlot: (inv.item.equipmentSlot ?? undefined) as InventoryItem["item"]["equipmentSlot"],
        strBonus: inv.item.strBonus,
        dexBonus: inv.item.dexBonus,
        conBonus: inv.item.conBonus,
        intBonus: inv.item.intBonus,
        wisBonus: inv.item.wisBonus,
        chaBonus: inv.item.chaBonus,
        acBonus: inv.item.acBonus,
        attackBonus: inv.item.attackBonus,
        damageDice: inv.item.damageDice ?? undefined,
        properties: (inv.item.properties as Record<string, unknown>) ?? {},
        supplementSource: inv.item.supplementSource,
      },
    })),
    notes: (row.notes as Record<string, string>) ?? {},
    isPublic: row.isPublic,
  };
}
