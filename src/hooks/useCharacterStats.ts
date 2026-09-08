// ============================================================
// useCharacterStats — Hook reativo para cálculo de atributos
//
// Retorna T20CharacterStats: estende os stats D&D-base com os
// cálculos nativos de Tormenta20 (t20Base, t20Final, PV, PM, Defesa).
// ============================================================

import { useMemo, useCallback } from "react";
import { useCharacterStore } from "../store/character-store";
import { computeCharacterStats, getModifier } from "../lib/utils/character-calculator";
import { maxPM, maxPV } from "../lib/engine/grants";
import { getClassDef, pmAttrModDaClasse } from "../lib/data/classes";
import type {
  T20CharacterStats,
  Attributes,
  AttributeKey,
  EquipmentSlot,
} from "../types";

const ATTR_KEYS: AttributeKey[] = ["str", "dex", "con", "int", "wis", "cha"];

export function useCharacterStats(): T20CharacterStats | null {
  const character = useCharacterStore((s) => s.character);
  const flexibleRacialBonuses = useCharacterStore((s) => s.flexibleRacialBonuses);
  const equippedItems = useCharacterStore((s) => s.equippedItems);

  return useMemo((): T20CharacterStats | null => {
    if (!character) return null;

    // Stats legados (mantém AttributeCard, CombatStats, HpTracker funcionando)
    const base = computeCharacterStats(character);

    // ── Atributos em escala T20 ────────────────────────────
    // Em T20 o atributo É o modificador (-1 a 4+).
    // Regra: bônus de raça soma ao modificador, não à pontuação.
    const baseScores: Record<AttributeKey, number> = {
      str: character.baseStr,
      dex: character.baseDex,
      con: character.baseCon,
      int: character.baseInt,
      wis: character.baseWis,
      cha: character.baseCha,
    };

    const t20Base = {} as Attributes;
    const raceBonus = {} as Attributes;
    const t20Final = {} as Attributes;

    for (const key of ATTR_KEYS) {
      t20Base[key] = getModifier(baseScores[key]);
      // Bônus fixo da raça + +1 por cada escolha flexível neste atributo
      const fixedBonus = (character.race as unknown as Record<string, unknown>)[`${key}Bonus`] as number ?? 0;
      const flexBonus  = flexibleRacialBonuses.filter((a) => a === key).length;
      raceBonus[key]   = fixedBonus + flexBonus;
      t20Final[key]    = t20Base[key] + raceBonus[key];
    }

    // ── Estatísticas secundárias ───────────────────────────
    const primaryClass = character.classes[0]?.class;
    // PV ciente de nível: Σ por classe + Constituição EM CADA NÍVEL (regra do livro).
    const maxHp = maxPV(
      character.classes.map((c) => {
        const def = getClassDef(c.class.name);
        return {
          pvBase: def?.pvBase ?? c.class.initialHp,
          pvPerLevel: def?.pvPerLevel ?? 0,
          level: c.classLevel,
        };
      }),
      t20Final.con
    );
    // PM ciente de nível: Σ ((PM por nível + atributo da classe, quando houver)
    // × nível na classe).
    const chave = (primaryClass?.primaryAttribute ?? "int") as AttributeKey;
    const pmClasses = character.classes.map((c) => ({
      pmPerLevel: c.class.manaPerLevel || c.class.initialMana,
      level: c.classLevel,
      pmAttrMod: pmAttrModDaClasse(c.class.name, (a) => t20Final[a], chave),
    }));
    const maxMana = maxPM(pmClasses);
    const armorBonus  = equippedItems.body?.defenseBonus ?? 0;
    const shieldBonus = equippedItems.offHand?.category === "shield"
      ? equippedItems.offHand.defenseBonus ?? 0
      : 0;
    const defense = 10 + t20Final.dex + armorBonus + shieldBonus;

    return {
      ...base,
      calculatedMaxHp: maxHp,
      t20Base,
      t20Final,
      raceBonus,
      maxHp,
      maxMana,
      defense,
    };
  }, [character, flexibleRacialBonuses, equippedItems]);
}

// ─── Hook para ações de inventário ───────────────────────────
export function useInventoryActions() {
  const { character, updateInventory } = useCharacterStore((state) => ({
    character: state.character,
    updateInventory: state.updateInventory,
  }));

  const equipItem = useCallback(
    async (inventoryItemId: string, slot: EquipmentSlot) => {
      if (!character) return;
      const updatedInventory = character.inventory.map((inv) => {
        if (inv.isEquipped && inv.equippedSlot === slot)
          return { ...inv, isEquipped: false, equippedSlot: undefined };
        if (inv.id === inventoryItemId)
          return { ...inv, isEquipped: true, equippedSlot: slot };
        return inv;
      });
      updateInventory(updatedInventory);
      await persistEquipChange(inventoryItemId, slot, true);
    },
    [character, updateInventory]
  );

  const unequipItem = useCallback(
    async (inventoryItemId: string) => {
      if (!character) return;
      const updatedInventory = character.inventory.map((inv) =>
        inv.id === inventoryItemId
          ? { ...inv, isEquipped: false, equippedSlot: undefined }
          : inv
      );
      updateInventory(updatedInventory);
      await persistEquipChange(inventoryItemId, null, false);
    },
    [character, updateInventory]
  );

  const moveItem = useCallback(
    async (inventoryItemId: string, targetSlot: EquipmentSlot | "inventory") => {
      if (targetSlot === "inventory") {
        await unequipItem(inventoryItemId);
      } else {
        await equipItem(inventoryItemId, targetSlot);
      }
    },
    [equipItem, unequipItem]
  );

  return { equipItem, unequipItem, moveItem };
}

async function persistEquipChange(
  inventoryItemId: string,
  slot: EquipmentSlot | null,
  isEquipped: boolean
) {
  await fetch(`/api/characters/inventory/${inventoryItemId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isEquipped, equippedSlot: slot }),
  });
}
