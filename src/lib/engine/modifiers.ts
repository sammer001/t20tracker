// ============================================================
// MODIFIER — um número, num alvo, com um tipo, vindo de uma fonte
// ============================================================
//
// Quase metade dos campos de `ResolvedGrants` dizia a mesma coisa com nomes
// diferentes: `defenseBonus`, `skillBonusFlat`, `skillBonusUntrained`,
// `attributes`, `resistances`, `movement`, `carryCapacity`, `pvFromGrants`,
// `pmFromGrants`, `attrScalings`, `skillAttrScalings` e os quatro baldes de
// `typedBonuses`. Cada um ganhou campo próprio porque foi implementado num dia
// diferente — e cada um trouxe junto uma cópia da regra de stacking.
//
// São todos a mesma forma: **um número, somado num alvo, com um tipo de bônus,
// vindo de uma fonte** — o que Foundry chama de Active Effect e o Pathbuilder
// de modifier stack. Uma coleção só, e a regra de stacking passa a existir em
// UM lugar (ver `totalFor`).
//
// O que isso compra, além de encolher o tipo:
//   • Explicabilidade. Com `source` em todo modificador, "Defesa 22 = 10 + 4
//     (DES) + 5 (armadura) + 3 (Esquiva)" sai do próprio dado — ver `breakdown`.
//   • Homebrew sem PR. Declarar `{ target, op, value, bonusType }` não exige
//     um `case` novo no motor.

import type { AttrKey } from "../../types/grants";
import { attrScaleValue } from "./scaled";

// ─── Alvo ───────────────────────────────────────────────────────
//
// String, e não união discriminada, de propósito: é o que permite a um criador
// de conteúdo endereçar um alvo novo sem que o motor ganhe uma variante. A
// gramática é `dominio` ou `dominio.chave`:
//
//   "defense" · "pv" · "pm" · "carry"
//   "attribute.str" · "skill.Atletismo" · "skill.*"
//   "resistance.fogo" · "movement.walk"
//
// Os construtores abaixo existem para que o motor não escreva essas strings à
// mão e erre um ponto.
export type ModifierTarget = string;

export const T = {
  defense: "defense",
  pv: "pv",
  pm: "pm",
  carry: "carry",
  attribute: (a: AttrKey) => `attribute.${a}`,
  skill: (s: string) => `skill.${s}`,
  resistance: (d: string) => `resistance.${d}`,
  movement: (m: string) => `movement.${m}`,
} as const;

/** Domínio e chave de um alvo — `skill.Atletismo` → `["skill", "Atletismo"]`. */
export function splitTarget(target: ModifierTarget): [string, string | undefined] {
  const i = target.indexOf(".");
  return i === -1 ? [target, undefined] : [target.slice(0, i), target.slice(i + 1)];
}

// ─── Operação ───────────────────────────────────────────────────
//
// `add` soma; `max` vale o maior. Duas, porque são as duas que o livro usa: um
// bônus soma, e um deslocamento BASE é absoluto (entre o 6m do Anão e o 12m do
// Elfo vale o maior, não 18m). `override`/`multiply` entram quando um poder
// pedir — o ponto de extensão é este enum e a função `totalFor`.
export type ModifierOp = "add" | "max";

// ─── Valor ──────────────────────────────────────────────────────
//
// Adiado = "some seu Carisma aqui", que não tem número enquanto os
// modificadores finais não existem. Antes isso vivia numa lista paralela
// (`attrScalings`), que quem consumia precisava lembrar de somar à parte; agora
// mora no próprio modificador e a fase derivada o fecha (ver `closeDeferred`).
export type ModifierValue = number | { attr: AttrKey; capByLevel: boolean };

export interface Modifier {
  target: ModifierTarget;
  op: ModifierOp;
  value: ModifierValue;
  /** Ausente = sem tipo (soma livre). Mesmo tipo não acumula: vale o maior. */
  bonusType?: string;
  /** Habilidade/poder que concedeu — é o que faz o tooltip da ficha existir. */
  source?: string;
  /**
   * Só vale nas perícias em que o personagem NÃO é treinado (Herói dos Sete
   * Instrumentos). É restrição do ALVO, não do personagem — quem sabe se a
   * perícia é treinada é quem projeta —, por isso não é um Predicate.
   */
  onlyUntrained?: boolean;
}

export const isDeferred = (v: ModifierValue): v is { attr: AttrKey; capByLevel: boolean } =>
  typeof v !== "number";

/**
 * Fecha os valores adiados com os modificadores finais.
 * `capByLevel` = min(mod, nível) — "soma seu Carisma na Defesa, limitado pelo
 * seu nível" (Insolência, Autoconfiança, Braços Calejados).
 */
export function closeDeferred(
  mods: readonly Modifier[],
  attrs: Record<AttrKey, number>,
  level: number
): Modifier[] {
  return mods.map((m) =>
    isDeferred(m.value) ? { ...m, value: attrScaleValue(m.value, attrs, level) } : m
  );
}

// ─── A regra de stacking, uma vez ───────────────────────────────
//
// Estava espalhada por `putTyped`, `collapseTyped`, o `case movement`, o
// `case skillBonus`, o merge e mais uma cópia no pipeline — que divergiu: a
// Defesa colapsava os baldes de cada fonte SEPARADAMENTE antes de somar, então
// dois bônus "esquiva" de fontes diferentes acumulavam (+2 e +3 viravam +5 em
// vez de +3), enquanto a mesma situação em perícia acertava. É esse o custo de
// escrever a mesma regra em dois lugares.
//
// A regra:
//   • Modificadores COM bonusType: agrupados por tipo, cada grupo vale o seu
//     MAIOR (é o que "tipo de bônus" significa).
//   • Modificadores SEM tipo: agrupados por operação — os `add` somam, os `max`
//     valem o maior. Deslocamento é o caso que precisa dos dois no mesmo alvo:
//     base é `max`, bônus é `add`, e o total é a soma dos dois grupos.
//   • O total do alvo é a soma dos resultados de todos os grupos.
//
// Um valor ainda adiado vale 0 — a fase derivada é que o fecha. Chamar isto
// antes dela é erro de fase, não um número menor.
//
// `groupTotals` devolve as parcelas separadas porque a ficha precisa delas: o
// deslocamento mostra "base 9m + bônus 3m − penalidade 3m", não só o total.
// `totalFor` é a soma, e é o que quase todo consumidor quer.
export interface GroupTotals {
  /** Grupo `max` sem tipo — o deslocamento BASE, que é absoluto. */
  absolute: number;
  /** Grupo `add` sem tipo — os bônus que somam livremente. */
  additive: number;
  /** Soma dos máximos de cada bonusType. */
  typed: number;
  /** absolute + additive + typed. */
  total: number;
}

export function groupTotals(
  mods: readonly Modifier[],
  target: ModifierTarget,
  opts: { trained?: boolean } = {}
): GroupTotals {
  let additive = 0;
  let maiorSemTipo: number | undefined;
  const porTipo = new Map<string, number>();

  for (const m of mods) {
    if (m.target !== target) continue;
    if (m.onlyUntrained && opts.trained) continue;
    if (isDeferred(m.value)) continue;
    const v = m.value;
    if (m.bonusType !== undefined) {
      const atual = porTipo.get(m.bonusType);
      porTipo.set(m.bonusType, atual === undefined ? v : Math.max(atual, v));
    } else if (m.op === "max") {
      maiorSemTipo = maiorSemTipo === undefined ? v : Math.max(maiorSemTipo, v);
    } else {
      additive += v;
    }
  }

  let typed = 0;
  for (const v of porTipo.values()) typed += v;
  const absolute = maiorSemTipo ?? 0;
  return { absolute, additive, typed, total: absolute + additive + typed };
}

export function totalFor(
  mods: readonly Modifier[],
  target: ModifierTarget,
  opts: { trained?: boolean } = {}
): number {
  return groupTotals(mods, target, opts).total;
}

/**
 * O mesmo cálculo, mas dizendo de onde veio cada parcela — é o dado cru do
 * "Defesa 22 = 10 + 4 (DES) + 5 (armadura) + 3 (Esquiva)" que toda ficha boa
 * mostra. Só os modificadores que EFETIVAMENTE contam aparecem: o perdedor de
 * um empate por tipo fica de fora, porque ele não está no total.
 */
export function breakdown(
  mods: readonly Modifier[],
  target: ModifierTarget,
  opts: { trained?: boolean } = {}
): { value: number; source?: string; bonusType?: string }[] {
  const contam: Modifier[] = [];
  const vencedorDoTipo = new Map<string, Modifier>();

  for (const m of mods) {
    if (m.target !== target) continue;
    if (m.onlyUntrained && opts.trained) continue;
    if (isDeferred(m.value)) continue;
    if (m.bonusType === undefined) {
      if (m.op === "add") contam.push(m);
      continue;
    }
    const atual = vencedorDoTipo.get(m.bonusType);
    if (!atual || (m.value as number) > (atual.value as number)) vencedorDoTipo.set(m.bonusType, m);
  }
  // Entre os `max` sem tipo vence um só (a base do deslocamento).
  const semTipoMax = mods.filter(
    (m) => m.target === target && m.bonusType === undefined && m.op === "max" && !isDeferred(m.value)
  );
  if (semTipoMax.length) {
    contam.push(semTipoMax.reduce((a, b) => ((b.value as number) > (a.value as number) ? b : a)));
  }
  contam.push(...vencedorDoTipo.values());

  return contam.map((m) => ({
    value: m.value as number,
    ...(m.source ? { source: m.source } : {}),
    ...(m.bonusType ? { bonusType: m.bonusType } : {}),
  }));
}

/** Todos os alvos tocados por uma coleção — útil para projeções e depuração. */
export function targetsOf(mods: readonly Modifier[]): Set<ModifierTarget> {
  const s = new Set<ModifierTarget>();
  for (const m of mods) s.add(m.target);
  return s;
}
