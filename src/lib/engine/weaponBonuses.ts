// ============================================================
// BÔNUS DE ARMA — resolvedor puro (ataque, dano e crítico)
// ============================================================
// O motor de grants coletava `attackBonuses`, `damageBonuses` e `critModifiers`
// e ninguém os resolvia numa rolagem: o poder aparecia na ficha como texto e a
// rolagem ignorava. Aqui eles viram número, escopados por `weaponGroup`.
//
// Além dos grants, o dano carrega a regra base de T20 — corpo a corpo e
// arremesso somam Força; arco e besta não somam atributo nenhum. Ataque não
// tem regra base própria: o teste é a perícia (Luta/Pontaria), que já traz o
// atributo pelo motor de perícias.
//
// Puro: recebe a arma, os modificadores finais e os grants coletados, devolve
// as parcelas. Quem rola soma; quem exibe mostra a conta.

import type { AttrKey, BonusSource } from "../../types/grants";
import type { CreationItemDef } from "../constants/items";
import { ATTR_ABBR } from "../constants/skills";
import { effectiveWeaponRange } from "./itemChoice";

// Uma parcela somada à rolagem, já rotulada para aparecer na conta.
export interface DamageModifier {
  label: string; // "For", "Sab", "poder"
  value: number;
}

// Escopo de um bonus: por GRUPO (todas as armas de fogo) ou por NOME (a arma
// que o jogador escolheu no Foco em Arma). Um bonus sem escopo vale para toda
// arma; com os dois, precisa casar os dois.
export interface WeaponScope {
  weaponGroup?: string;
  // Nomes exatos do catalogo. E lista porque um "slug" de escolha pode cobrir
  // uma familia — "machado" e seis itens diferentes (ver weaponFamilies.ts).
  weaponNames?: string[];
}

export function scopeMatches(item: CreationItemDef, scope: WeaponScope): boolean {
  if (scope.weaponNames && !scope.weaponNames.includes(item.name)) return false;
  if (scope.weaponGroup && !weaponInGroup(item, scope.weaponGroup)) return false;
  return true;
}

export interface DamageBonusGrant extends WeaponScope {
  source: BonusSource;
}

export interface CritModifierGrant extends WeaponScope {
  rangeBonus?: number;      // "margem de ameaça +1" → o NÚMERO diminui (20 → 19)
  multiplierBonus?: number; // "multiplicador +1" → ×2 → ×3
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
  // Grupos por TIPO DE DANO ("arma de perfuração", "arma de corte") — Adaga
  // Noturna, Corte Lacerante, Estocada Pungente e afins escopam por aí. O tipo
  // já está registrado na string de dano ("1d4 perf", "1d8 cort", "1d6 cont"),
  // inclusive nas armas de dano duplo ("cont/perf"), então é fato derivado e
  // não um `groups` novo a manter em 60 itens.
  "dano-perfuracao": (i) => hasDamageType(i, "perf"),
  "dano-corte": (i) => hasDamageType(i, "cort"),
  "dano-impacto": (i) => hasDamageType(i, "cont"),
};

// A string de dano cita este tipo? Cobre dano duplo ("cont/perf") e as armas
// com duas linhas de dano ("1d8 cort/1d10 cort", da lança montada).
function hasDamageType(item: CreationItemDef, abbrev: string): boolean {
  return (item.damage ?? "").includes(abbrev);
}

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
  return scopeMatches(item, bonus);
}

// Resolve a lista de grants em parcelas. Ataque e dano usam grants de mesmo
// formato ({ source, weaponGroup }), então a resolução é uma só.
function bonusParts(
  item: CreationItemDef,
  modifiers: Partial<Record<AttrKey, number>>,
  bonuses: DamageBonusGrant[]
): DamageModifier[] {
  const out: DamageModifier[] = [];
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
  out.push(...bonusParts(item, modifiers, bonuses));

  return out;
}

// Ataque não tem regra base própria aqui: o teste é a perícia (Luta/Pontaria),
// que o motor de perícias já resolve com o atributo. Sobram os grants.
export function attackModifiers(
  item: CreationItemDef,
  modifiers: Partial<Record<AttrKey, number>>,
  bonuses: DamageBonusGrant[] = []
): DamageModifier[] {
  return bonusParts(item, modifiers, bonuses);
}

export function sumDamageModifiers(mods: DamageModifier[]): number {
  return mods.reduce((total, m) => total + m.value, 0);
}

// Quantos passos a arma sobe/desce na tabela do livro (ver damageSteps.ts).
export function damageStepsFor(
  item: CreationItemDef,
  steps: ({ value: number } & WeaponScope)[] = []
): number {
  return steps.filter((s) => scopeMatches(item, s)).reduce((t, s) => t + s.value, 0);
}

// Troca o dado de uma notação mantendo a quantidade: ("3d8", "d12") → "3d12".
// Notação que não case com NdM volta intacta.
function withDie(dice: string, die: string): string {
  const m = dice.match(/^(\d*)d\d+(.*)$/i);
  if (!m) return dice;
  return `${m[1]}${die.startsWith("d") ? die : `d${die}`}${m[2]}`;
}

// "O dado de dano de Golpe Divino aumenta para d12" (Arma Sagrada): a troca
// vale para os dados daquela habilidade e só quando a arma casa com o escopo
// do upgrade — tipicamente a arma preferida da divindade.
export interface DamageDiceUpgrade extends WeaponScope {
  abilityId: string;
  die: string;
}

// Dados EXTRAS de dano que valem para esta arma (Golpe Divino: "+1d8"). Vêm
// separados dos modificadores porque são rolados, não somados. `upgrades`
// troca o dado dos que vieram da habilidade alvo (d8 → d12), sem tocar nos
// dados de outras fontes — a Vindicação do mesmo paladino continua d8.
export function damageDiceFor(
  item: CreationItemDef,
  bonuses: ({ dice: string; source?: string } & WeaponScope)[] = [],
  upgrades: DamageDiceUpgrade[] = []
): string[] {
  const aplicaveis = upgrades.filter((u) => scopeMatches(item, u));
  return bonuses
    .filter((b) => scopeMatches(item, b))
    .map((b) => {
      const up = b.source ? aplicaveis.find((u) => u.abilityId === b.source) : undefined;
      return up ? withDie(b.dice, up.die) : b.dice;
    });
}

// ─── Armas que não são item de catálogo ───────────────────────
// Punho e arma natural não se compram nem se equipam, mas rolam ataque e dano
// como qualquer arma. Sintetizá-las como CreationItem deixa o dock, os
// resolvedores de bônus e o weaponInGroup funcionarem sem caso especial.

// Base de T20 para um ataque desarmado sem nenhum poder. Poderes que melhoram
// o golpe (Estilo Desarmado, Briga do Lutador) declaram `unarmedDamage`.
export const BASE_UNARMED_DICE = "1d3";

// Média de uma notação: NdM vale N × (M+1)/2.
function diceAverage(d: string): number {
  const m = d.match(/^(\d*)d(\d+)/i);
  if (!m) return 0;
  const count = m[1] ? Number(m[1]) : 1;
  return count * (Number(m[2]) + 1) / 2;
}

// Maior dado entre os declarados, comparado por MÉDIA — não por faces.
// A progressão da Briga do Lutador passa por 1d10 → 2d6: 2d6 tem menos faces
// e mesmo assim é o passo maior (média 7 contra 5,5). Comparar faces daria a
// resposta errada exatamente no nível 13.
export function bestDice(dice: string[]): string {
  return dice.reduce(
    (melhor, atual) => (diceAverage(atual) > diceAverage(melhor) ? atual : melhor),
    BASE_UNARMED_DICE
  );
}

function pseudoWeapon(
  name: string,
  damage: string,
  groups: string[],
  extra: Partial<CreationItemDef> = {}
): CreationItemDef & { instanceId: string } {
  return {
    name,
    category: "weapon",
    weight: 0,
    price: "—",
    equipSlot: "none",
    damage,
    groups,
    spaces: 0,
    description: "",
    ...extra,
    instanceId: `virtual-${name}`,
  };
}

// `melee` para somar Força (regra base de dano), `unarmed` para casar os
// grants do Lutador.
export function unarmedWeapon(declaredDice: string[] = []) {
  return pseudoWeapon(
    "Desarmado",
    `${bestDice(declaredDice)} impacto`,
    ["melee", "unarmed"],
    { description: "Soco, chute, joelhada. Sempre disponível." }
  );
}

export function naturalWeaponItems(
  naturals: { name: string; damage: string; critMargin?: number; critMultiplier?: number }[] = []
) {
  return naturals.map((n) =>
    pseudoWeapon(n.name, n.damage, ["melee", "natural"], {
      critMargin: n.critMargin,
      critMultiplier: n.critMultiplier,
      description: "Arma natural concedida por poder.",
    })
  );
}

// ─── Manobras de combate ──────────────────────────────────────
// Derrubar/desarmar/quebrar são TESTES DE ATAQUE em T20 ("+2 em testes de
// ataque para derrubar"), então a rolagem é a mesma do acerto — Luta mais o
// que a arma somar — com este bônus por cima. Diferente de attack/damage,
// `maneuverBonus` não tem weaponGroup: o escopo é a manobra, não a arma.
// Agarrar entra na mesma família: em T20 também é teste de ataque (Luta),
// então o mesmo modificador e a mesma rolagem servem.
export type Maneuver = "derrubar" | "desarmar" | "quebrar" | "agarrar";

export interface ManeuverBonusGrant {
  maneuver: Maneuver;
  value: number;
}

export function maneuverModifier(
  maneuver: Maneuver,
  bonuses: ManeuverBonusGrant[] = []
): number {
  return bonuses
    .filter((b) => b.maneuver === maneuver)
    .reduce((total, b) => total + b.value, 0);
}

// ─── Perfil de crítico com os grants aplicados ────────────────
// A arma traz a margem/multiplicador base; os `critModifier` de poder mexem
// nos dois. Atenção ao sinal: "margem de ameaça aumenta em +1" alarga a faixa,
// ou seja, o NÚMERO cai (20 → 19). O piso é 2 — um 1 natural nunca ameaça.
export function critProfile(
  item: CreationItemDef,
  mods: CritModifierGrant[] = []
): { margin: number; multiplier: number } {
  let margin = item.critMargin ?? 20;
  let multiplier = item.critMultiplier ?? 2;

  for (const m of mods) {
    if (!scopeMatches(item, m)) continue;
    margin -= m.rangeBonus ?? 0;
    multiplier += m.multiplierBonus ?? 0;
  }

  return { margin: Math.max(2, margin), multiplier };
}
