// ============================================================
// ACESSO A LISTAS DE MAGIA — regras derivadas dos grants 'spellAccess'
// ============================================================
//
// Uma regra = { traditions, schools? }. A lista de regras do personagem é a
// UNIÃO de todos os grants 'spellAccess' (diretos + escolhidos via 'choice').
// Uma magia é aprendível se ALGUMA regra casa (tradição ∧ escola) e o círculo
// cabe no nível (maxCircle — fonte única da progressão, em ./grants).

import type { SpellTradition } from "../../types/grants";
import { maxCircle } from "./grants";

export interface SpellAccessRule {
  traditions: SpellTradition[];
  schools?: string[];
}

// Lado da MAGIA: "ambas" casa com qualquer tradição do conjurador.
export interface SpellLike {
  school: string;
  circle: number;
  tradition: "arcana" | "divina" | "ambas";
}

function traditionMatches(spell: SpellLike, rule: SpellAccessRule): boolean {
  if (spell.tradition === "ambas") return rule.traditions.length > 0;
  return rule.traditions.includes(spell.tradition);
}

function schoolMatches(spell: SpellLike, rule: SpellAccessRule): boolean {
  if (!rule.schools || rule.schools.length === 0) return true;
  return rule.schools.includes(spell.school);
}

export function canLearnSpell(
  spell: SpellLike,
  rules: SpellAccessRule[],
  level: number
): boolean {
  if (spell.circle > maxCircle(level)) return false;
  return rules.some((r) => traditionMatches(spell, r) && schoolMatches(spell, r));
}

// Degradação graciosa: conjurador (budget>0) de classe ainda NÃO migrada
// (zero regras) mantém o comportamento antigo (lista inteira). A UI decide
// e loga um console.warn — ver SpellbookSelection.
export function shouldFallbackToFullList(
  rules: SpellAccessRule[],
  isCaster: boolean
): boolean {
  return isCaster && rules.length === 0;
}
