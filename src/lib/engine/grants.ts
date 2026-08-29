// ============================================================
// MOTOR DE GRANTS — resolvedor puro + seletores cientes de nível
// ============================================================
//
// Sem side effects: recebe Grant[] + nível + seleções de choice e
// devolve o agregado derivado. Os mecanismos legados (proficiências,
// bônus de magia, injeção de itens, sub-escolhas de classe) viram
// dados de entrada aqui, em vez de lógica espalhada pela store.

import type {
  Grant,
  Scaled,
  AttrKey,
  SkillKey,
  SenseKind,
  MovementMode,
  WeaponCategory,
  SpellTradition,
  ResolvedChoices,
  PendingChoice,
  BonusSource,
} from "../../types/grants";
import type { Power } from "../../types/powers";
import type { SpellDef } from "../constants/spells";
import type { SkillDef } from "../constants/skills";
import { DEITY_WEAPON } from "../../types/grants";
import {
  byKey,
  combineInto,
  concat,
  last,
  max,
  or,
  struct,
  sum,
  unionSet,
  type Shape,
} from "./combiners";
import { resolveEntityQuery } from "./queryResolver";
import { resolveItemChoice } from "./itemChoice";

const ALL_ATTRS: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];

// ─── Resultado agregado da resolução ──────────────────────────
export interface ResolvedGrants {
  attributes: Partial<Record<AttrKey, number>>;       // deltas somados
  skills: Set<SkillKey>;
  proficiencies: Set<string>;
  senses: { sense: SenseKind; range?: number }[];
  // Por modo: `value` = maior BASE declarada (raça/habilidade racial); `bonus` =
  // soma dos grants `kind:"bonus"` (Atlético +3m, Mensageiro +3m). Quem exibe o
  // deslocamento soma os dois — ver character.ts::displacement.
  movement: Partial<Record<MovementMode, { value: number; bonus: number; ignoreLoadPenalty: boolean }>>;
  resistances: Record<string, number>;
  // Bônus de Defesa "outros" (grants de poder/raça) — fora de armadura/escudo.
  defenseBonus: number;
  abilities: Set<string>;
  items: { itemId: string; qty: number }[];
  grantedSpells: string[];
  bonusSpellsKnown: number;
  // Override de atributo-chave por magia: spellId → atributo. Vence override de tradição.
  spellCastingAttr: Record<string, AttrKey>;
  // Overrides de chave por tradição (a precedência é resolvida no pipeline).
  castingAttrOverrides: { scope: "arcana" | "divina" | "all"; attr: AttrKey }[];
  // PV/PM vindos de grants (base + perLevel + perPatamar), já escalados pelo nível.
  pvFromGrants: number;
  pmFromGrants: number;
  // Escalas baseadas em ATRIBUTO (Scaled { attr } / { attrCappedByLevel }) —
  // não têm valor aqui (modifiers ainda não existem); character.ts resolve.
  // capByLevel = min(mod, nível). target = onde somar o resultado.
  attrScalings: { target: "pv" | "pm" | "defense" | "carry"; attr: AttrKey; capByLevel: boolean }[];
  skillAttrScalings: { skill: string; attr: AttrKey; capByLevel: boolean }[];
  // Catálogo (Parte A): recategorização de armas e reduções de custo de PM.
  weaponRecategorizations: { weapons: string[]; treatAs: WeaponCategory }[];
  pmCostReductions: { scope: string; value: number }[];
  // Regras de acesso a listas de magia (tradição × escolas) — ver engine/spellAccess.ts.
  spellAccessRules: { traditions: SpellTradition[]; schools?: string[] }[];
  // Magias divinas concedidas (Devoção): conjuradas com Sabedoria (ver devotion.ts).
  divineSpells: string[];
  hasDivineSpellcasting: boolean;
  // Bônus de ataque/dano acumulados de grants (raça, poder, classe).
  // Resolvidos em display-time: source.attr → modificador do atributo final.
  attackBonuses: { source: BonusSource; weaponGroup?: string; weaponNames?: string[] }[];
  damageBonuses: { source: BonusSource; weaponGroup?: string; weaponNames?: string[] }[];
  // Dados extras de dano ja resolvidos pelo nivel (Golpe Divino). `source` é a
  // habilidade/poder que concedeu o dado — é por ele que `damageDiceUpgrade`
  // sabe QUAIS dados trocar (o d8 do Golpe Divino, não o d8 da Vindicação).
  damageDiceBonuses: { dice: string; source?: string; weaponGroup?: string; weaponNames?: string[] }[];
  // Trocas de dado por habilidade de origem ("o dado do Golpe Divino vira d12").
  damageDiceUpgrades: { abilityId: string; die: string; weaponGroup?: string; weaponNames?: string[] }[];
  // Cura: bonus somado uma vez, bonus por dado, e efeitos proprios rolaveis.
  // Passos de dano ja resolvidos (Scaled -> numero), por grupo de arma.
  damageSteps: { value: number; weaponGroup?: string; weaponNames?: string[] }[];
  healBonuses: { source: BonusSource; magicalOnly?: boolean }[];
  healPerDie: number;
  healingAbilities: { name: string; dice: string; pmCost?: number }[];
  // Bônus de margem de ameaça/multiplicador de crítico e de manobra —
  // mesmo nível de exibição que attackBonuses/damageBonuses (coletados, sem
  // resolvedor de rolagem de ataque/manobra ainda).
  critModifiers: { rangeBonus?: number; multiplierBonus?: number; weaponGroup?: string; weaponNames?: string[] }[];
  maneuverBonuses: { maneuver: "derrubar" | "desarmar" | "quebrar" | "agarrar"; value: number }[];
  // Espaços extras de carga (grant `carryCapacity`), já escalados pelo nível.
  // Escalas por atributo entram em attrScalings com target "carry".
  carryCapacity: number;
  // Dados de dano desarmado declarados por poderes; o maior vence (weaponBonuses).
  unarmedDamageDice: string[];
  // Armas naturais concedidas (mordida, patas). Viram alvo de rolagem no dock.
  naturalWeapons: { name: string; damage: string; critMargin?: number; critMultiplier?: number }[];
  // Trocas de atributo aplicadas pelo pipeline (character.ts) a perícia/PV
  // específicos — ver Grant 'attributeSwap'.
  attributeSwaps: { scope: { kind: "skill"; skill: string } | { kind: "pv" }; from: AttrKey; to: AttrKey }[];
  // Parte B: condicionais ainda NÃO avaliados — o pipeline os resolve depois de
  // ter atributos finais/equipamento (CONDITIONS precisa do personagem derivado).
  conditionals: { when: string; grants: Grant[] }[];
  // Choices ainda sem seleção suficiente (para a UI cobrar do jogador).
  pendingChoices: PendingChoice[];
  // Fase 4 — bônus de perícia SEM bonusType (somam livremente).
  skillBonusFlat: Record<string, number>;
  // Coringa restrito: vale só nas perícias em que o personagem NÃO é treinado.
  // Fica fora de skillBonusFlat porque só o pipeline sabe quem é treinado.
  skillBonusUntrained: number;
  // Fase 4 — bônus tipados: mesmo bonusType não acumula (guardamos o MAIOR);
  // colapsados no pipeline. Untyped NÃO entra aqui (vai nos campos somados).
  typedBonuses: {
    skill: Record<string, Record<string, number>>;      // skillName → bonusType → max
    defense: Record<string, number>;                     // bonusType → max
    movement: Partial<Record<MovementMode, Record<string, number>>>;
    attribute: Partial<Record<AttrKey, Record<string, number>>>;
  };
}

// A regra de deslocamento de UM modo, escrita uma vez: base absoluta vale o
// MAIOR (raça Anão 6m vs. Elfo 12m), bônus SOMAM (+3m do Atlético com +3m do
// Mensageiro = +6m) e a isenção de penalidade de carga basta uma fonte ligar.
// Sem a distinção base/bônus, um +3m de poder era comparado com o 9m da raça e
// simplesmente sumia — o bug que motivou o campo `kind`.
const MOVEMENT_MODE = struct<{ value: number; bonus: number; ignoreLoadPenalty: boolean }>({
  value: max,
  bonus: sum,
  ignoreLoadPenalty: or,
});

export interface ResolveContext {
  level: number;
  resolvedChoices?: ResolvedChoices;
  // Parte A: catálogo de habilidades para expansão recursiva de `ability` →
  // AbilityDef.grants (efeitos passivos da própria habilidade).
  // `type` é usado pelo toggle: habilidades "active"/"reaction" só expandem
  // seus grants se o abilityId estiver em activeToggles.
  abilityDefs?: Record<string, { grants?: Grant[]; type?: string }>;
  // IDs de habilidades ativas cujo toggle está ligado (efêmero, estado de UI).
  // Habilidades passivas ignoram esta lista. Active/reaction sem toggle = grants não aplicados.
  activeToggles?: string[];
  // Parte F: perícias já treinadas (classe + INT + origem + Versátil). Usado
  // para filtrar opções de perícia em colisão ao enfileirar choices.
  trainedSkills?: Set<string>;
  powerCatalog?: Power[];
  // Catálogo de itens para resolver query { entity: "item" } em choices.
  itemCatalog?: Record<string, import("../constants/items").CreationItemDef>;
  spells?: SpellDef[];
  // Catálogo de perícias para resolver query { entity: "skill" } em choices.
  skills?: Record<string, SkillDef>;
  // Círculo máximo de magia que o personagem alcança (progressão da classe ×
  // nível). Corta as opções de { entity:"spell", upToMaxCircle:true } — ver
  // Conhecimento Mágico. Calculado ANTES de resolver (só depende de nível e da
  // progressão da classe), por isso não há circularidade.
  maxCircle?: number;
  // Arma(s) preferida(s) da divindade do personagem, já resolvidas para nomes
  // do catálogo (ver engine/devotion.ts::deityWeapons). Substituem o coringa
  // DEITY_WEAPON em `weaponNames`. Ausente = sem devoção → o coringa não casa
  // com arma nenhuma. "todas" (Nimb) = escopo sem restrição de nome.
  deityWeapons?: string[] | "todas";
  // Contagem de poderes já adquiridos por categoria (ex.: { tormenta: 3 }) —
  // pré-computada pelo chamador (character.ts) ANTES de resolver, a partir dos
  // grants/escolhas flat. Usada por Scaled.porOutroPoderDaCategoria.
  categoryCounts?: Record<string, number>;
}

// ─── A forma de ResolvedGrants como DADO ──────────────────────
//
// Uma linha por campo, declarando COMO ele se combina. `emptyResolved` e
// `mergeResolved` são derivados daqui, então a regra de cada campo existe em um
// lugar só — e um campo novo na interface acima vira erro de compilação aqui
// (o `-?` do Shape<> exige a chave), em vez do bug silencioso de antes: fundir
// esquecido não quebrava o build, só fazia o bônus sumir ao juntar raça+classe.
const SHAPE: Shape<ResolvedGrants> = {
  // Somas puras.
  defenseBonus: sum,
  bonusSpellsKnown: sum,
  pvFromGrants: sum,
  pmFromGrants: sum,
  healPerDie: sum,
  carryCapacity: sum,
  skillBonusUntrained: sum,
  hasDivineSpellcasting: or,

  // Conjuntos: a mesma perícia treinada por duas fontes é uma perícia.
  skills: unionSet<SkillKey>(),
  proficiencies: unionSet<string>(),
  abilities: unionSet<string>(),

  // Mapas somados por chave.
  attributes: byKey<ResolvedGrants["attributes"]>(sum),
  resistances: byKey<ResolvedGrants["resistances"]>(sum),
  skillBonusFlat: byKey<ResolvedGrants["skillBonusFlat"]>(sum),
  // Override por magia: a última fonte vence (era um Object.assign em cadeia).
  spellCastingAttr: byKey<ResolvedGrants["spellCastingAttr"]>(last<AttrKey>()),

  // Deslocamento: base pelo MAIOR, bônus SOMADOS, penalidade de carga por OU.
  // Esta linha é a regra inteira — o `case "movement"` do resolvedor usa este
  // mesmo combinador, então não há como as duas metades divergirem.
  movement: byKey<ResolvedGrants["movement"]>(MOVEMENT_MODE),

  // Bônus tipados: dentro do mesmo bonusType vale o maior; entre tipos
  // diferentes, somam (o `collapseTyped` do pipeline faz a soma).
  typedBonuses: struct<ResolvedGrants["typedBonuses"]>({
    skill: byKey<ResolvedGrants["typedBonuses"]["skill"]>(byKey<Record<string, number>>(max)),
    defense: byKey<ResolvedGrants["typedBonuses"]["defense"]>(max),
    movement: byKey<ResolvedGrants["typedBonuses"]["movement"]>(byKey<Record<string, number>>(max)),
    attribute: byKey<ResolvedGrants["typedBonuses"]["attribute"]>(byKey<Record<string, number>>(max)),
  }),

  // Listas: acumulam preservando ordem. A maioria é "recado para a próxima
  // fase" (attrScalings, conditionals) ou efeito de exibição (ataque, dano).
  senses: concat<ResolvedGrants["senses"][number]>(),
  items: concat<ResolvedGrants["items"][number]>(),
  grantedSpells: concat<string>(),
  castingAttrOverrides: concat<ResolvedGrants["castingAttrOverrides"][number]>(),
  attrScalings: concat<ResolvedGrants["attrScalings"][number]>(),
  skillAttrScalings: concat<ResolvedGrants["skillAttrScalings"][number]>(),
  weaponRecategorizations: concat<ResolvedGrants["weaponRecategorizations"][number]>(),
  pmCostReductions: concat<ResolvedGrants["pmCostReductions"][number]>(),
  spellAccessRules: concat<ResolvedGrants["spellAccessRules"][number]>(),
  divineSpells: concat<string>(),
  attackBonuses: concat<ResolvedGrants["attackBonuses"][number]>(),
  damageBonuses: concat<ResolvedGrants["damageBonuses"][number]>(),
  damageDiceBonuses: concat<ResolvedGrants["damageDiceBonuses"][number]>(),
  damageDiceUpgrades: concat<ResolvedGrants["damageDiceUpgrades"][number]>(),
  damageSteps: concat<ResolvedGrants["damageSteps"][number]>(),
  healBonuses: concat<ResolvedGrants["healBonuses"][number]>(),
  healingAbilities: concat<ResolvedGrants["healingAbilities"][number]>(),
  critModifiers: concat<ResolvedGrants["critModifiers"][number]>(),
  maneuverBonuses: concat<ResolvedGrants["maneuverBonuses"][number]>(),
  unarmedDamageDice: concat<string>(),
  naturalWeapons: concat<ResolvedGrants["naturalWeapons"][number]>(),
  attributeSwaps: concat<ResolvedGrants["attributeSwaps"][number]>(),
  conditionals: concat<ResolvedGrants["conditionals"][number]>(),
  pendingChoices: concat<ResolvedGrants["pendingChoices"][number]>(),
};

/**
 * Personagem sem nenhum grant — o elemento neutro do merge.
 *
 * Escrito como literal, e não como `zeroOf(SHAPE)`, por duas razões. A completude
 * aqui já é garantida pelo compilador (o tipo de retorno é fechado: campo novo na
 * interface sem zero aqui não compila) — este nunca foi o lado do bug de campo
 * esquecido; o `mergeResolved` é que era. E é chamado uma vez por resolução: um
 * literal é uma alocação com forma fixa, contra ~40 chamadas de closure e outras
 * tantas transições de forma do objeto montado campo a campo — medidos ~6 µs por
 * resolução, num total de ~25 µs.
 *
 * Que ele concorde com o SHAPE está fixado em teste (`emptyResolved() ≡ zeroOf(SHAPE)`),
 * porque o tipo garante que os campos existam, não que estejam zerados.
 */
export function emptyResolved(): ResolvedGrants {
  return {
    attributes: {},
    skills: new Set(),
    proficiencies: new Set(),
    senses: [],
    movement: {},
    resistances: {},
    defenseBonus: 0,
    abilities: new Set(),
    items: [],
    grantedSpells: [],
    bonusSpellsKnown: 0,
    spellCastingAttr: {},
    castingAttrOverrides: [],
    pvFromGrants: 0,
    pmFromGrants: 0,
    attrScalings: [],
    skillAttrScalings: [],
    weaponRecategorizations: [],
    pmCostReductions: [],
    spellAccessRules: [],
    divineSpells: [],
    hasDivineSpellcasting: false,
    attackBonuses: [],
    damageBonuses: [],
    damageDiceBonuses: [],
    damageDiceUpgrades: [],
    damageSteps: [],
    healBonuses: [],
    healPerDie: 0,
    healingAbilities: [],
    critModifiers: [],
    maneuverBonuses: [],
    carryCapacity: 0,
    unarmedDamageDice: [],
    naturalWeapons: [],
    attributeSwaps: [],
    conditionals: [],
    pendingChoices: [],
    skillBonusFlat: {},
    skillBonusUntrained: 0,
    typedBonuses: { skill: {}, defense: {}, movement: {}, attribute: {} },
  };
}

/** Exposto para o teste que amarra o literal acima ao SHAPE. */
export const RESOLVED_SHAPE = SHAPE;

// Funde vários ResolvedGrants (ex.: raça + origem + classe + itens) numa única
// visão derivada. Derivado do SHAPE: não há corpo a manter em dia.
//
// A lei que amarra isto ao resolvedor está em grants.homomorphism.test.ts:
//   merge([resolve(a), resolve(b)]) === resolve([...a, ...b])
export function mergeResolved(parts: ResolvedGrants[]): ResolvedGrants {
  return combineInto(SHAPE, emptyResolved(), parts);
}

// Escala um valor "base + perLevel × (nível − 1)" (regra dos grants perLevel).
// ex.: Anão "+3 PV no 1º nível e +1 por nível" → scalePerLevel(3, 1, level).
export function scalePerLevel(base: number, perLevel: number, level: number): number {
  return base + perLevel * Math.max(0, level - 1);
}

// Patamar de poder em T20 a partir do nível:
//   Iniciante (1–4) = 1 · Veterano (5–10) = 2 · Campeão (11–16) = 3 · Lenda (17–20) = 4.
// Usado por grants 'pm' com perPatamar (ex.: Paladino do "Bem": +2 PM por patamar).
export function tierOf(level: number): 1 | 2 | 3 | 4 {
  if (level >= 17) return 4;
  if (level >= 11) return 3;
  if (level >= 5) return 2;
  return 1;
}

// ─── Faixas por nível ─────────────────────────────────────────
// Vale a MAIOR faixa cujo `min` o personagem já alcançou. É o padrão dos
// degraus do livro ("+1; no 7º nível +2; no 15º nível +3", "1d6 … 2d10"),
// e aparecia copiado em cinco lugares — Scaled.byLevel, damageDice, healing,
// unarmedDamage e o resumo de grant da ficha —, sempre como
// `[...arr].filter().sort()[0]`: duas alocações e um sort O(n log n) para
// achar um máximo, no caminho quente de cada re-resolução.
//
// Um único percurso resolve. `>` estrito preserva o desempate do sort estável
// que isto substitui: entre faixas de `min` igual, vence a PRIMEIRA declarada.
export function pickByLevel<T extends { min: number }>(
  faixas: readonly T[],
  level: number
): T | undefined {
  let melhor: T | undefined;
  for (const f of faixas) {
    if (level >= f.min && (melhor === undefined || f.min > melhor.min)) melhor = f;
  }
  return melhor;
}

// ─── Valor escalável (Parte C) ────────────────────────────────
// number → constante. objeto → base + porNivel×nível + porPatamar×patamar.
//
// O caso `{ attr }` ("soma sua Sabedoria no total de PM") NÃO tem valor aqui:
// os modificadores finais só existem depois deste passo. A versão anterior
// devolvia 0 para ele — um número perfeitamente plausível —, e cabia a quem
// chamava lembrar de também chamar `attrScalingOf` e guardar o recado para o
// pipeline. Quem esquecia não recebia erro nenhum: o valor simplesmente sumia.
// E alguém esqueceu — a ficha imprimia "+0 Defesa" para a Insolência e o
// "+0 Iniciativa" do Bucaneiro, e um situacional feito só desses grants somava
// 0 e era descartado antes de chegar à tela.
//
// A união etiquetada tira a escolha das mãos de quem chama: não dá para somar
// um ScaledResult sem antes dizer o que fazer com o caso adiado.
//
// categoryCounts (default {}) resolve `porOutroPoderDaCategoria` — chamadores
// que não passam contagem (ex.: preview de grant avulso na UI) recebem 0.
export type ScaledResult =
  | { kind: "value"; n: number }
  | { kind: "deferred"; attr: AttrKey; capByLevel: boolean };

export function evalScaled(
  v: Scaled,
  level: number,
  categoryCounts: Record<string, number> = {}
): ScaledResult {
  if (typeof v === "number") return { kind: "value", n: v };
  if ("attr" in v) return { kind: "deferred", attr: v.attr, capByLevel: false };
  if ("attrCappedByLevel" in v)
    return { kind: "deferred", attr: v.attrCappedByLevel, capByLevel: true };
  if ("byLevel" in v) return { kind: "value", n: pickByLevel(v.byLevel, level)?.value ?? 0 };
  if ("porOutroPoderDaCategoria" in v) {
    const { category, per, value, base } = v.porOutroPoderDaCategoria;
    const outros = Math.max(0, (categoryCounts[category] ?? 0) - 1);
    return { kind: "value", n: (base ?? 0) + Math.floor(outros / per) * value };
  }
  return {
    kind: "value",
    n: (v.base ?? 0) + (v.porNivel ?? 0) * level + (v.porPatamar ?? 0) * tierOf(level),
  };
}

// Fecha um valor adiado agora que os modificadores finais existem.
// `capByLevel` = min(mod, nível) — "soma seu Carisma na Defesa, limitado pelo
// seu nível" (Insolência, Autoconfiança, Braços Calejados). A regra estava
// escrita três vezes em character.ts e faltava na ficha; aqui é uma só.
export function attrScaleValue(
  s: { attr: AttrKey; capByLevel: boolean },
  modifiers: Record<AttrKey, number>,
  level: number
): number {
  const m = modifiers[s.attr];
  return s.capByLevel ? Math.min(m, level) : m;
}

// Valor de EXIBIÇÃO de um Scaled: o adiado deixa de valer 0 porque quem exibe
// já tem os modificadores finais na mão. É o que a ficha deve usar — ver o
// comentário de evalScaled sobre o "+0 Defesa".
export function scaledDisplayValue(
  v: Scaled,
  level: number,
  categoryCounts: Record<string, number>,
  modifiers: Record<AttrKey, number>
): number {
  const r = evalScaled(v, level, categoryCounts);
  return r.kind === "value" ? r.n : attrScaleValue(r, modifiers, level);
}

// ─── Helpers de stacking tipado (Fase 4) ─────────────────────
// Colapsa um bucket bonusType→valor: cada tipo já guarda seu máximo, então
// somar os valores dá "stack entre tipos, max dentro do tipo".
export function collapseTyped(bucket: Record<string, number>): number {
  let total = 0;
  for (const v of Object.values(bucket)) total += v;
  return total;
}

// Mantém o MAIOR valor por bonusType num bucket — a mesma regra que o SHAPE
// declara para os typedBonuses, aplicada aqui pelo mesmo combinador. A primeira
// escrita entra como veio (sem passar pelo neutro), para que um bônus tipado
// negativo não seja cortado por um max(0, …).
function putTyped(bucket: Record<string, number>, bonusType: string, value: number): void {
  const atual = bucket[bonusType];
  bucket[bonusType] = atual === undefined ? value : max.merge(atual, value);
}

// ─── Progressão de magias por classe (Parte E) ────────────────
// Lê um mapa nível→valor escolhendo a maior chave ≤ nível ("step function").
// Substitui qualquer círculo/quantidade hardcoded.
export function lookupByLevel(map: Record<number, number>, level: number): number {
  let chosen = 0;
  let bestLv = -1;
  for (const k of Object.keys(map)) {
    const lv = Number(k);
    if (lv <= level && lv > bestLv) {
      bestLv = lv;
      chosen = map[lv];
    }
  }
  return chosen;
}

export interface SpellProgression {
  atributoChave: AttrKey;
  conhecidasPorNivel: Record<number, number>;
  circuloMaxPorNivel: Record<number, number>;
}

export function classMaxCircle(prog: SpellProgression, level: number): 0 | 1 | 2 | 3 | 4 | 5 {
  return Math.min(5, Math.max(0, lookupByLevel(prog.circuloMaxPorNivel, level))) as 0 | 1 | 2 | 3 | 4 | 5;
}
export function classSpellsKnown(prog: SpellProgression, level: number): number {
  return lookupByLevel(prog.conhecidasPorNivel, level);
}

// ─── Resolvedor recursivo ─────────────────────────────────────
export function resolveGrants(
  grants: Grant[],
  ctx: ResolveContext
): ResolvedGrants {
  const out = emptyResolved();
  const resolvedChoices = ctx.resolvedChoices ?? {};

  // Troca o coringa DEITY_WEAPON pela arma real do deus. Devolver `undefined`
  // significa "sem restrição de nome" (Nimb: qualquer arma); devolver uma lista
  // vazia significa "não casa com nada" (sem devoção, ou deus sem arma).
  function scopeNames(names: string[] | undefined): string[] | undefined {
    if (!names || !names.includes(DEITY_WEAPON)) return names;
    const outros = names.filter((n) => n !== DEITY_WEAPON);
    if (ctx.deityWeapons === "todas") return undefined;
    return [...outros, ...(ctx.deityWeapons ?? [])];
  }

  // Contexto que desce na recursão junto do grant.
  //   source     = habilidade sendo expandida agora (carimbada nos dados de
  //                dano, para `damageDiceUpgrade` saber a quem pertencem).
  //   acquiredAt = choiceId em que ESTE ramo foi escolhido (o "poder do 4º
  //                nível"), usado para dar identidade a cada aquisição.
  //   namespace  = prefixo aplicado aos choiceIds aninhados. Só existe dentro
  //                de um poder REPETÍVEL: sem ele, escolher Aumento de Atributo
  //                duas vezes gravava as duas na mesma chave e a segunda
  //                sobrescrevia a primeira — o jogador ficava com um +1 só.
  interface ApplyCtx {
    source?: string;
    acquiredAt?: string;
    namespace?: string;
  }

  // `visiting` previne recursão infinita na expansão ability → AbilityDef.grants
  // (Parte A): uma habilidade não pode reentrar em si mesma na mesma cadeia.
  function apply(g: Grant, visiting: Set<string>, actx: ApplyCtx = {}): void {
    const { source, namespace } = actx;
    // Identidade da escolha neste ponto da árvore (ver `namespace` acima).
    const choiceIdOf = (id: string) => (namespace ? `${namespace}/${id}` : id);
    switch (g.type) {
      case "attribute":
        if (g.bonusType) {
          let bucket = out.typedBonuses.attribute[g.attr];
          if (!bucket) { bucket = {}; out.typedBonuses.attribute[g.attr] = bucket; }
          putTyped(bucket, g.bonusType, g.value);
        } else {
          out.attributes[g.attr] = (out.attributes[g.attr] ?? 0) + g.value;
        }
        break;
      case "skill":
        out.skills.add(g.skill);
        break;
      case "proficiency":
        out.proficiencies.add(g.proficiencyId);
        break;
      case "sense":
        out.senses.push({ sense: g.sense, range: g.range });
        break;
      case "movement": {
        if (g.bonusType) {
          let bucket = out.typedBonuses.movement[g.mode];
          if (!bucket) { bucket = {}; out.typedBonuses.movement[g.mode] = bucket; }
          putTyped(bucket, g.bonusType, g.value);
          break;
        }
        // Um grant é uma contribuição de um modo; fundi-la no que já existe é
        // exatamente o que MOVEMENT_MODE faz — a mesma regra que o merge usa.
        const contribuicao = {
          value: g.kind === "bonus" ? 0 : g.value,
          bonus: g.kind === "bonus" ? g.value : 0,
          ignoreLoadPenalty: g.ignoreLoadPenalty === true,
        };
        out.movement[g.mode] = MOVEMENT_MODE.merge(
          out.movement[g.mode] ?? MOVEMENT_MODE.empty(),
          contribuicao
        );
        break;
      }
      case "pv": {
        // value:Scaled (Parte C) tem precedência; senão a forma legada base/perLevel.
        if (g.value === undefined) {
          out.pvFromGrants += scalePerLevel(g.base ?? 0, g.perLevel ?? 0, ctx.level);
          break;
        }
        const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
        if (r.kind === "deferred") out.attrScalings.push({ target: "pv", attr: r.attr, capByLevel: r.capByLevel });
        else out.pvFromGrants += r.n;
        break;
      }
      case "pm": {
        if (g.value === undefined) {
          out.pmFromGrants +=
            scalePerLevel(g.base ?? 0, g.perLevel ?? 0, ctx.level) +
            (g.perPatamar ?? 0) * tierOf(ctx.level);
          break;
        }
        const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
        if (r.kind === "deferred") out.attrScalings.push({ target: "pm", attr: r.attr, capByLevel: r.capByLevel });
        else out.pmFromGrants += r.n;
        break;
      }
      case "resistance": {
        // O contrato do Scaled { attr } vale em pv/pm/defense/skillBonus/carry —
        // são os alvos que attrScalings sabe endereçar. Resistência não tem
        // alvo, então um dado adiado aqui é dado malformado: vale 0, como
        // sempre valeu, mas agora dito em voz alta em vez de escorregar pelo
        // `resolveScaled`.
        const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
        if (r.kind === "value") {
          out.resistances[g.damageType] = (out.resistances[g.damageType] ?? 0) + r.n;
        }
        break;
      }
      case "defense": {
        const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
        if (r.kind === "deferred") {
          out.attrScalings.push({ target: "defense", attr: r.attr, capByLevel: r.capByLevel });
          break;
        }
        if (g.bonusType) putTyped(out.typedBonuses.defense, g.bonusType, r.n);
        else out.defenseBonus += r.n;
        break;
      }
      case "ability": {
        out.abilities.add(g.abilityId);
        // Parte A: expansão recursiva dos efeitos da habilidade.
        // Habilidades "active"/"reaction" só expandem grants se estiverem em activeToggles.
        const def = ctx.abilityDefs?.[g.abilityId];
        if (def?.grants && !visiting.has(g.abilityId)) {
          const isActive = def.type === "active" || def.type === "reaction";
          if (isActive && !ctx.activeToggles?.includes(g.abilityId)) break;
          const next = new Set(visiting);
          next.add(g.abilityId);
          // Poder repetível escolhido dentro de um choice: as escolhas
          // internas dele passam a viver sob a chave daquela aquisição.
          const repetivel = ctx.powerCatalog?.find((p) => p.id === g.abilityId)?.repeatable;
          const nextNamespace =
            repetivel && actx.acquiredAt ? actx.acquiredAt : namespace;
          for (const ig of def.grants)
            apply(ig, next, { source: g.abilityId, acquiredAt: actx.acquiredAt, namespace: nextNamespace });
        }
        break;
      }
      case "item":
        out.items.push({ itemId: g.itemId, qty: g.qty ?? 1 });
        break;
      case "spell":
        if (g.spellId) {
          out.grantedSpells.push(g.spellId);
          // Magia divina concedida → conjurada com Sabedoria (Devoção).
          if (g.divine) {
            out.divineSpells.push(g.spellId);
            out.hasDivineSpellcasting = true;
          }
          if (g.castingAttr) out.spellCastingAttr[g.spellId] = g.castingAttr;
        }
        out.bonusSpellsKnown += g.bonusKnown ?? 0;
        break;
      case "pmCostReduction":
        out.pmCostReductions.push({ scope: g.scope, value: g.value });
        break;
      case "spellAccess":
        out.spellAccessRules.push({ traditions: g.traditions, schools: g.schools });
        break;
      case "weaponCategory":
        out.weaponRecategorizations.push({ weapons: g.weapons, treatAs: g.treatAs });
        break;
      case "attributeChoice": {
        // Açúcar sintático: desugar para um 'choice' equivalente — "value em
        // `count` atributos distintos, exceto `exclude`" — e reaproveitar toda
        // a maquinaria de resolução/pendência dos choices comuns.
        const options: Grant[] = ALL_ATTRS
          .filter((a) => !(g.exclude ?? []).includes(a))
          .map((attr) => ({ type: "attribute", attr, value: g.value }));
        apply({ type: "choice", choiceId: g.choiceId, pick: g.count, options }, visiting, actx);
        break;
      }
      case "skillChoice": {
        // Açúcar: desugar para 'choice' e reaproveitar TODA a maquinaria
        // (pendência, colisão de perícia já treinada, resolvedChoices).
        const options: Grant[] = g.options.map((skill) => ({ type: "skill", skill }));
          apply({ type: "choice", choiceId: g.choiceId, pick: g.pick, options }, visiting, actx);
          break;
        }
      case "skillBonus": {
        const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
        if (r.kind === "deferred") {
          out.skillAttrScalings.push({ skill: g.skill, attr: r.attr, capByLevel: r.capByLevel });
          break;
        }
        const v = r.n;
        if (g.onlyUntrained) {
          out.skillBonusUntrained += v;
        } else if (g.bonusType) {
          let bucket = out.typedBonuses.skill[g.skill];
          if (!bucket) { bucket = {}; out.typedBonuses.skill[g.skill] = bucket; }
          putTyped(bucket, g.bonusType, v);
        } else {
          out.skillBonusFlat[g.skill] = (out.skillBonusFlat[g.skill] !== undefined ? out.skillBonusFlat[g.skill] : 0) + v;
        }
        break;
      }
      case "conditional":
        // Parte B: não avalia agora — adia para o pipeline, que tem o
        // personagem derivado (atributos finais + equipamento) para checar
        // CONDITIONS[when]. Guarda intacto (homebrew só declara `when`).
        out.conditionals.push({ when: g.when, grants: g.grants });
        break;
      case "choice": {
        // Generaliza isFinalized: resolvedChoices guarda os grants já
        // escolhidos (mapeados pela UI/adaptadores). Aplica-os; se ainda
        // faltam escolhas, enfileira em pendingChoices para a UI cobrar.
        const choiceId = choiceIdOf(g.choiceId);
        const chosen = resolvedChoices[choiceId] ?? [];
        // recursão: sub-grants escolhidos, sabendo ONDE foram escolhidos
        for (const og of chosen) apply(og, visiting, { ...actx, acquiredAt: choiceId });
        if (chosen.length < g.pick) {
          // Resolve query dinamicamente (aditiva sobre g.options)
          let queryOptions: Grant[] = [];
          if (g.query) {
            queryOptions = resolveEntityQuery(g.query, {
              items: ctx.itemCatalog ?? {},
              powers: ctx.powerCatalog,
              spells: ctx.spells,
              skills: ctx.skills,
              maxCircle: ctx.maxCircle,
            });
          }
          const allOptions = [...g.options, ...queryOptions];

          // Parte F: remove colisões de perícias já treinadas
          const colliding: string[] = [];
          const offered = allOptions.filter((o) => {
            if (o.type === "skill" && ctx.trainedSkills?.has(o.skill)) {
              colliding.push(o.skill);
              return false;
            }
            return true;
          });

          out.pendingChoices.push({
            choiceId,
            pick: g.pick,
            remaining: g.pick - chosen.length,
            options: offered,
            ...(g.swappable ? { swappable: g.swappable } : {}),
            ...(colliding.length ? { collidingSkills: colliding } : {}),
            ...(g.query ? { query: g.query } : {}),
            ...(g.label ? { label: g.label } : {}),
          });
        }
        break;
      }
      case "itemChoice": {
        // Mesmo mecanismo de "choice" (resolvedChoices/pendingChoices), mas as
        // opções vêm de resolveItemChoice(filter) em vez de options/query.
        const choiceId = choiceIdOf(g.choiceId);
        const chosen = resolvedChoices[choiceId] ?? [];
        for (const og of chosen) apply(og, visiting, { ...actx, acquiredAt: choiceId });
        if (chosen.length < g.quantity) {
          const options = resolveItemChoice(g.filter, ctx.itemCatalog ?? {}).map(
            (it) => ({ type: "item" as const, itemId: it.name })
          );
          out.pendingChoices.push({
            choiceId,
            pick: g.quantity,
            remaining: g.quantity - chosen.length,
            options,
            label: g.label,
          });
        }
        break;
      }
      case "castingAttrOverride":
        out.castingAttrOverrides.push({ scope: g.scope, attr: g.attr });
        break;
      case "grantBundle":
        for (const ig of g.grants) apply(ig, visiting, actx);
        break;
      case "attackBonus":
        out.attackBonuses.push({ source: g.source, weaponGroup: g.weaponGroup, weaponNames: scopeNames(g.weaponNames) });
        break;
      case "damageDice": {
        const faixa = pickByLevel(g.byLevel, ctx.level);
        if (faixa) out.damageDiceBonuses.push({ dice: faixa.dice, source, weaponGroup: g.weaponGroup, weaponNames: scopeNames(g.weaponNames) });
        break;
      }
      case "damageDiceUpgrade":
        out.damageDiceUpgrades.push({
          abilityId: g.abilityId,
          die: g.die,
          weaponGroup: g.weaponGroup,
          weaponNames: scopeNames(g.weaponNames),
        });
        break;
      case "damageStep": {
        // Como resistance: passo de dano não é alvo de attrScalings, então um
        // Scaled adiado aqui não tem para onde ir — não vira passo nenhum.
        const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
        if (r.kind === "value" && r.n !== 0)
          out.damageSteps.push({ value: r.n, weaponGroup: g.weaponGroup, weaponNames: scopeNames(g.weaponNames) });
        break;
      }
      case "healBonus":
        out.healBonuses.push({ source: g.source, magicalOnly: g.magicalOnly });
        break;
      case "healPerDie":
        out.healPerDie += g.value;
        break;
      case "healing": {
        const faixa = pickByLevel(g.byLevel, ctx.level);
        if (faixa) out.healingAbilities.push({ name: g.name, dice: faixa.dice, pmCost: g.pmCost });
        break;
      }
      case "damageBonus":
        out.damageBonuses.push({ source: g.source, weaponGroup: g.weaponGroup, weaponNames: scopeNames(g.weaponNames) });
        break;
      case "critModifier":
        out.critModifiers.push({
          rangeBonus: g.rangeBonus,
          multiplierBonus: g.multiplierBonus,
          weaponGroup: g.weaponGroup,
          weaponNames: scopeNames(g.weaponNames),
        });
        break;
      case "unarmedDamage": {
        // Faixa de maior `min` que o nível alcança.
        const faixa = pickByLevel(g.byLevel, ctx.level);
        if (faixa) out.unarmedDamageDice.push(faixa.dice);
        break;
      }
      case "naturalWeapon":
        out.naturalWeapons.push({
          name: g.name,
          damage: g.damage,
          critMargin: g.critMargin,
          critMultiplier: g.critMultiplier,
        });
        break;
      case "maneuverBonus":
        out.maneuverBonuses.push({ maneuver: g.maneuver, value: g.value });
        break;
      case "carryCapacity": {
        // Mesma mecânica de pv/pm: { attr } vira escala resolvida no pipeline
        // (os modificadores só existem depois deste passo).
        const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
        if (r.kind === "deferred") out.attrScalings.push({ target: "carry", attr: r.attr, capByLevel: r.capByLevel });
        else out.carryCapacity += r.n;
        break;
      }
      case "attributeSwap":
        out.attributeSwaps.push({ scope: g.scope, from: g.from, to: g.to });
        break;
      default: {
        // Exaustividade (transversal): se uma nova variante de Grant for
        // adicionada sem tratamento aqui, o TypeScript acusa neste ponto.
        const _exhaustive: never = g;
        void _exhaustive;
      }
    }
  }

  for (const g of grants) apply(g, new Set<string>());
  return out;
}

// ─── Resolução da troca por opção (Parte D) ───────────────────
// Dada a opção escolhida e o `swappable` do choice, devolve `to` quando a
// opção casa com `match` e o jogador optou pela troca; senão a própria opção.
export function swapOption(
  chosen: Grant,
  swappable: { match: "skill"; to: Grant } | undefined,
  swap: boolean
): Grant {
  if (!swap || !swappable) return chosen;
  if (swappable.match === "skill" && chosen.type === "skill") return swappable.to;
  return chosen;
}

// Mapeia as seleções de um choice (com flag de troca por pick) para os grants
// finais a gravar em resolvedChoices.
export function resolveChoiceGrants(
  choice: { swappable?: { match: "skill"; to: Grant } },
  picks: { option: Grant; swap?: boolean }[]
): Grant[] {
  return picks.map((p) => swapOption(p.option, choice.swappable, p.swap ?? false));
}

// ============================================================
// SELETORES CIENTES DE NÍVEL
// ============================================================

// Círculo máximo de magia acessível por nível (T20):
// 1º no nível 1, 2º no 5, 3º no 9, 4º no 13, 5º no 17.
export function maxCircle(level: number): 1 | 2 | 3 | 4 | 5 {
  const c = Math.min(5, Math.max(1, Math.floor((level - 1) / 4) + 1));
  return c as 1 | 2 | 3 | 4 | 5;
}

// Bônus de treino de perícia em função do nível e do treinamento:
//   não treinado = 0 · treinado = +2 · 7º nível = +4 · 15º nível = +6.
export function trainingBonus(level: number, trained: boolean): 0 | 2 | 4 | 6 {
  if (!trained) return 0;
  if (level >= 15) return 6;
  if (level >= 7) return 4;
  return 2;
}

// Bônus total de perícia: floor(nível / 2) + mod(atributo-chave) + treino.
export function skillBonus(args: {
  level: number;
  attrMod: number;
  trained: boolean;
}): number {
  return (
    Math.floor(args.level / 2) +
    args.attrMod +
    trainingBonus(args.level, args.trained)
  );
}

// PV máximo: Σ (pvBase + pvPerLevel × (nível − 1)) por classe + mod(CON).
// pvBase é o valor do 1º nível (antes do CON); pvPerLevel é o ganho por nível seguinte.
export function maxPV(
  classes: { pvBase: number; pvPerLevel: number; level: number }[],
  conMod: number
): number {
  const fromClasses = classes.reduce(
    (sum, c) => sum + c.pvBase + c.pvPerLevel * Math.max(0, c.level - 1),
    0
  );
  return Math.max(0, fromClasses + conMod);
}

// PM máximo: Σ (pmPorNível_da_classe × nívelNaClasse) + mod(pmAttribute).
// Regra estrita: o modificador do atributo é somado UMA ÚNICA VEZ no total,
// nunca por classe nem por nível.
export function maxPM(
  classes: { pmPerLevel: number; level: number }[],
  pmAttrMod: number
): number {
  const fromClasses = classes.reduce(
    (sum, c) => sum + c.pmPerLevel * c.level,
    0
  );
  return Math.max(0, fromClasses + pmAttrMod);
}

// Nível total do personagem (soma das classes) — útil para proficiência/perícia.
export function totalLevel(classes: { level: number }[]): number {
  return classes.reduce((sum, c) => sum + c.level, 0);
}
