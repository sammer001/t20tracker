// ============================================================
// MODIFICADORES DE DANO DE ARMA — resolvedor puro
// ============================================================
// Até aqui a rolagem de dano somava só o que estava escrito na notação da arma
// ("2d8+2" → +2). Faltavam duas coisas:
//
//   1. a regra base de T20 — dano corpo a corpo e de arremesso soma o
//      modificador de Força (arco e besta não somam atributo nenhum);
//   2. os `damageBonus` vindos de poderes, que o motor de grants já coletava
//      em `ResolvedGrants.damageBonuses` mas ninguém resolvia numa rolagem.
//
// Puro: recebe a arma, os modificadores finais e os bônus coletados, devolve
// as parcelas. Quem rola soma; quem exibe mostra a conta.

import type { AttrKey, BonusSource } from "../../types/grants";
import type { CreationItemDef } from "../constants/items";
import { ATTR_ABBR } from "../constants/skills";
import { effectiveWeaponRange } from "./itemChoice";

export interface DamageModifier {
  label: string; // "FOR", "SAB", "poder"
  value: number;
}

export interface DamageBonusGrant {
  source: BonusSource;
  weaponGroup?: string;
}

// A arma soma Força no dano? Corpo a corpo sempre; à distância só se for
// arremessada (azagaia, lança). Arco e besta ficam de fora.
export function addsStrengthToDamage(item: CreationItemDef): boolean {
  if (item.category !== "weapon") return false;
  return effectiveWeaponRange(item) === "melee" || !!item.traits?.includes("arremesso");
}

// Bônus de poder vale para esta arma? Sem `weaponGroup` vale para todas; com
// grupo, só se a arma declarar esse grupo em `groups`.
//
// ponytail: hoje o catálogo só usa os grupos melee/ranged/axes-and-hammers/
// finesse, mas vários poderes miram grupos que nenhuma arma declara
// ("unarmed", "firearms", "light-melee", "azagaias-lancas-tridentes"). Esses
// bônus simplesmente não casam — é lacuna de conteúdo no catálogo, não desta
// função; preencher `groups` nas armas liga cada um deles sem tocar aqui.
function bonusApplies(bonus: DamageBonusGrant, item: CreationItemDef): boolean {
  return !bonus.weaponGroup || !!item.groups?.includes(bonus.weaponGroup);
}

export function damageModifiers(
  item: CreationItemDef,
  modifiers: Partial<Record<AttrKey, number>>,
  bonuses: DamageBonusGrant[] = []
): DamageModifier[] {
  const out: DamageModifier[] = [];

  if (addsStrengthToDamage(item)) {
    const forca = modifiers.str ?? 0;
    if (forca !== 0) out.push({ label: ATTR_ABBR.str, value: forca });
  }

  for (const bonus of bonuses) {
    if (!bonusApplies(bonus, item)) continue;
    const value =
      "flat" in bonus.source ? bonus.source.flat : modifiers[bonus.source.attr] ?? 0;
    if (value === 0) continue;
    out.push({
      label: "flat" in bonus.source ? "poder" : ATTR_ABBR[bonus.source.attr],
      value,
    });
  }

  return out;
}

export function sumDamageModifiers(mods: DamageModifier[]): number {
  return mods.reduce((total, m) => total + m.value, 0);
}
