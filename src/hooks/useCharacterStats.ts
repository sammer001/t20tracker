// ============================================================
// useCharacterStats — Hook reativo para cálculo de atributos
//
// Retorna T20CharacterStats: estende os stats D&D-base com os
// cálculos nativos de Tormenta20 (t20Base, t20Final, PV, PM, Defesa).
// ============================================================

import { useMemo } from "react";
import { useCharacterStore } from "../store/character-store";
import { computeCharacterStats, getModifier } from "../lib/utils/character-calculator";
import { maxPM } from "../lib/engine/grants";
import type {
  T20CharacterStats,
  Attributes,
  AttributeKey,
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
    const maxHp   = (primaryClass?.initialHp ?? 8) + t20Final.con;
    // PM ciente de nível: Σ (PM por nível × nível na classe) + mod do atributo
    // de conjuração, somado UMA única vez (regra estrita em maxPM).
    const pmAttr = primaryClass?.primaryAttribute ?? "int";
    const pmClasses = character.classes.map((c) => ({
      pmPerLevel: c.class.manaPerLevel || c.class.initialMana,
      level: c.classLevel,
    }));
    const maxMana = maxPM(pmClasses, t20Final[pmAttr]);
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
