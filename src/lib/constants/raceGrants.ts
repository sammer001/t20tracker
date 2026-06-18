// ============================================================
// TORMENTA20 — Fonte canônica de Grants de Raça
// ============================================================
//
// RACE_GRANTS: grants explícitos para raças migradas.
// resolveRaceGrants: ponto de entrada único para character.ts —
//   usa RACE_GRANTS primeiro; cai para derivação genérica (DB Race)
//   para raças ainda não migradas.

import type { Grant, AttrKey } from "../../types/grants";
import type { Race } from "../../types/index";
import { classSlug } from "./classAbilities";

const ALL_ATTRS: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];

// ─── Anão (Livro Básico) ──────────────────────────────────────
export const ANAO_GRANTS: Grant[] = [
  { type: "attribute", attr: "con", value: 2 },
  { type: "attribute", attr: "wis", value: 1 },
  { type: "attribute", attr: "dex", value: -1 },
  { type: "sense", sense: "darkvision", range: 18 },
  { type: "movement", mode: "walk", value: 6, ignoreLoadPenalty: true },
  { type: "pv", base: 3, perLevel: 1 },
  {
    type: "weaponCategory",
    weapons: ["Machado de Guerra", "Machado Grande", "Martelo de Guerra", "Picareta de Guerra"],
    treatAs: "simples",
  },
  { type: "ability", abilityId: "Conhecimento das Rochas" },
  { type: "ability", abilityId: "Tradição de Heredrimm" },
];

// Dahllan (Livro Básico) — TODO: completar traços do livro.
export const DAHLLAN_GRANTS: Grant[] = [
  { type: "attribute", attr: "wis", value: 2 },
  { type: "attribute", attr: "dex", value: 1 },
  { type: "attribute", attr: "int", value: -1 },
  { type: "ability", abilityId: "empatia-selvagem" },
  { type: "ability", abilityId: "armadura-alihanna" },
  { type: "ability", abilityId: "amiga-das-plantas" },
];

// Registro por slug. Adicionar uma raça aqui = ela usa este caminho.
export const RACE_GRANTS: Record<string, Grant[]> = {
  anao: ANAO_GRANTS,
  dahllan: DAHLLAN_GRANTS,
};

// Exportado para getRaceGrants legado (usado em RaceSelection.tsx).
export function getRaceGrants(raceName: string | undefined): Grant[] | undefined {
  if (!raceName) return undefined;
  return RACE_GRANTS[classSlug(raceName)];
}

// ─── Derivação genérica (fallback para raças não migradas) ────
// Converte os campos numéricos do tipo Race (DB) em Grant[].
function deriveRaceGrants(race: Race): Grant[] {
  const grants: Grant[] = [];

  const fixed: Record<AttrKey, number> = {
    str: race.strBonus, dex: race.dexBonus, con: race.conBonus,
    int: race.intBonus, wis: race.wisBonus, cha: race.chaBonus,
  };
  for (const attr of ALL_ATTRS) {
    if (fixed[attr] !== 0) grants.push({ type: "attribute", attr, value: fixed[attr] });
  }

  if (race.flexibleAttrCount > 0) {
    const options: Grant[] = ALL_ATTRS
      .filter((a) => !race.restrictedAttrs.includes(a))
      .map((attr) => ({ type: "attribute", attr, value: 1 }));
    grants.push({
      type: "choice",
      choiceId: `race:${race.id}:flex`,
      pick: race.flexibleAttrCount,
      options,
    });
  }

  for (const ab of race.specialAbilities ?? []) {
    grants.push({ type: "ability", abilityId: ab.name });
  }

  return grants;
}

// ─── Ponto de entrada único para engine/character.ts ──────────
// Tenta RACE_GRANTS (migrado); cai para derivação genérica do DB.
export function resolveRaceGrants(race: Race): Grant[] {
  return RACE_GRANTS[classSlug(race.name)] ?? deriveRaceGrants(race);
}
