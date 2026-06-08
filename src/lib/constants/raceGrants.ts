// ============================================================
// TORMENTA20 — Raças migradas para o contrato de Grants (PoC)
// ============================================================
//
// Prova de conceito: o Anão é descrito 100% via Grant[], sem lógica
// bespoke. Cobre attribute, sense, movement, pv (perLevel) e ability —
// tudo derivado pelo motor único.

import type { Grant } from "../../types/grants";
import { classSlug } from "./classAbilities"; // normalizador de slug reutilizado

// ─── Anão (Livro Básico) ──────────────────────────────────────
export const ANAO_GRANTS: Grant[] = [
  // Atributos: +2 Constituição, +1 Sabedoria, −1 Destreza.
  { type: "attribute", attr: "con", value: 2 },
  { type: "attribute", attr: "wis", value: 1 },
  { type: "attribute", attr: "dex", value: -1 },

  // Visão no Escuro.
  { type: "sense", sense: "darkvision", range: 18 },

  // Devagar e Sempre: deslocamento 6m que ignora penalidade de carga/armadura.
  { type: "movement", mode: "walk", value: 6, ignoreLoadPenalty: true },

  // Duro como Pedra: +3 PV no 1º nível e +1 por nível seguinte.
  { type: "pv", base: 3, perLevel: 1 },

  // Tradição de Heredrimm: trata machados, martelos e picaretas de guerra
  // como armas simples (recategorização — novo grant do catálogo, Parte A).
  {
    type: "weaponCategory",
    weapons: ["Machado de Guerra", "Machado Grande", "Martelo de Guerra", "Picareta de Guerra"],
    treatAs: "simples",
  },

  // Poderes raciais (habilidades concedidas).
  { type: "ability", abilityId: "Conhecimento das Rochas" },
  { type: "ability", abilityId: "Tradição de Heredrimm" },
];

// Registro por slug (espelha CLASS_ABILITIES / CLASS_PROFICIENCIES).
export const RACE_GRANTS: Record<string, Grant[]> = {
  anao: ANAO_GRANTS,
};

export function getRaceGrants(raceName: string | undefined): Grant[] | undefined {
  if (!raceName) return undefined;
  return RACE_GRANTS[classSlug(raceName)];
}
export const DAHLLAN_GRANTS: Grant[] = [
  // Atributos: +2 Constituição, +1 Sabedoria, −1 Destreza.
  { type: "attribute", attr: "wis", value: 2 },
  { type: "attribute", attr: "dex", value: 1 },
  { type: "attribute", attr: "int", value: -1 },

  // Visão no Escuro.
  { type: "sense", sense: "darkvision", range: 18 },

  // Devagar e Sempre: deslocamento 6m que ignora penalidade de carga/armadura.
  { type: "movement", mode: "walk", value: 6, ignoreLoadPenalty: true },

  // Duro como Pedra: +3 PV no 1º nível e +1 por nível seguinte.
  { type: "pv", base: 3, perLevel: 1 },

  // Tradição de Heredrimm: trata machados, martelos e picaretas de guerra
  // como armas simples (recategorização — novo grant do catálogo, Parte A).
  {
    type: "weaponCategory",
    weapons: ["Machado de Guerra", "Machado Grande", "Martelo de Guerra", "Picareta de Guerra"],
    treatAs: "simples",
  },

  // Poderes raciais (habilidades concedidas).
  { type: "ability", abilityId: "Conhecimento das Rochas" },
  { type: "ability", abilityId: "Tradição de Heredrimm" },
];