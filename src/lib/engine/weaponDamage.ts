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

const isMelee = (i: CreationItemDef) => effectiveWeaponRange(i) === "melee";
const isThrown = (i: CreationItemDef) => !!i.traits?.includes("arremesso");

// ─── Grupos DERIVADOS ─────────────────────────────────────────
// Metade dos grupos que os poderes miram já é fato registrado em `traits`
// ("leve", "finesse", "arremesso", "duas-maos") ou em `groups` ("melee",
// "ranged"). Repetir isso arma por arma criaria duas verdades para o mesmo
// dado — muda o trait, o grupo apodrece calado. Então esses são calculados
// aqui; o item só escreve o que é taxonomia de verdade e não dá para deduzir
// ("azagaias-lancas-tridentes", "katana", "firearms", "axes-and-hammers").
const DERIVED_GROUPS: Record<string, (item: CreationItemDef) => boolean> = {
  // Esgrimista: "arma corpo a corpo leve ou ágil".
  "light-melee": (i) =>
    isMelee(i) && !!(i.traits?.includes("leve") || i.traits?.includes("finesse")),
  // Crítico Brutal: "armas corpo a corpo e de arremesso".
  "melee-thrown": (i) => isMelee(i) || isThrown(i),
  // Estilo de Arremesso.
  arremesso: isThrown,
  // Ataque Poderoso a duas mãos.
  "duas-maos": (i) => !!i.traits?.includes("duas-maos"),
  // Estilo de Disparo: arma que DISPARA (arco, besta, funda, arma de fogo) —
  // arremessar não é disparar, então a azagaia fica de fora.
  disparo: (i) => effectiveWeaponRange(i) === "ranged" && !isThrown(i),
};

// A arma pertence ao grupo? Derivados primeiro; o resto lê `groups` do item.
export function weaponInGroup(item: CreationItemDef, group: string): boolean {
  const derived = DERIVED_GROUPS[group];
  return derived ? derived(item) : !!item.groups?.includes(group);
}

// A arma soma Força no dano? Corpo a corpo sempre; à distância só se for
// arremessada (azagaia). Arco, besta e funda ficam de fora — é o mesmo
// conjunto do grupo "melee-thrown".
export function addsStrengthToDamage(item: CreationItemDef): boolean {
  return item.category === "weapon" && weaponInGroup(item, "melee-thrown");
}

// Bônus de poder vale para esta arma? Sem `weaponGroup` vale para todas.
//
// ponytail: "unarmed" (Lutador) e "natural" (forma selvagem do Druida) não
// casam com arma nenhuma de propósito — não são itens de catálogo, são modos
// de combate. Ligá-los pede um alvo de rolagem que não existe ainda, não um
// grupo novo aqui.
function bonusApplies(bonus: DamageBonusGrant, item: CreationItemDef): boolean {
  return !bonus.weaponGroup || weaponInGroup(item, bonus.weaponGroup);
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
