// ============================================================
// CURA — resolvedor puro
// ============================================================
// Trinta magias ganharam `damage` com `type: "cura"` e rolavam o dado cru: o
// Carisma da Cura Gentil e o "+1 PV por dado" da Aura Restauradora eram texto
// na ficha. Aqui os dois viram parcela, no mesmo formato do dano — quem rola
// soma, quem exibe mostra a conta.
//
// A diferença entre os dois não é cosmética: um soma UMA VEZ, o outro escala
// com a quantidade de dados. Curar 1d8 ou 5d8 muda o segundo, não o primeiro.

import type { AttrKey, BonusSource } from "../../types/grants";
import { ATTR_ABBR } from "../constants/skills";
import type { DamageModifier } from "./weaponBonuses";

export interface HealBonusGrant {
  source: BonusSource;
  magicalOnly?: boolean;
}

// Quantos dados a notação rola: "2d8+2" → 2, "1d8" → 1.
export function diceCount(formula: string): number {
  const m = formula.trim().match(/^(\d*)d\d+/i);
  if (!m) return 0;
  return m[1] ? parseInt(m[1], 10) : 1;
}

// Parcelas somadas por fora do dado. `magical` diz se a fonte é uma
// habilidade mágica de cura — a Cura Gentil só vale para essas, e a perícia
// Cura (mundana) fica de fora.
export function healModifiers(
  formula: string,
  modifiers: Partial<Record<AttrKey, number>>,
  bonuses: HealBonusGrant[] = [],
  perDie = 0,
  magical = true
): DamageModifier[] {
  const out: DamageModifier[] = [];

  for (const b of bonuses) {
    if (b.magicalOnly && !magical) continue;
    const value = "flat" in b.source ? b.source.flat : modifiers[b.source.attr] ?? 0;
    if (value === 0) continue;
    out.push({
      label: "flat" in b.source ? "poder" : ATTR_ABBR[b.source.attr],
      value,
    });
  }

  const dados = diceCount(formula);
  if (perDie !== 0 && dados > 0) {
    out.push({ label: `${perDie > 0 ? "+" : ""}${perDie}/dado`, value: perDie * dados });
  }

  return out;
}

export function sumHealModifiers(mods: DamageModifier[]): number {
  return mods.reduce((total, m) => total + m.value, 0);
}
