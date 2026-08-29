// ============================================================
// RESOLVED GRANTS — o agregado, sua forma e como ele se funde
// ============================================================
//
// O tipo que o resolvedor produz, o contexto que ele consome, e o SHAPE que
// declara como cada campo se combina — com `emptyResolved` e `mergeResolved`
// derivados dele. Separado de grants.ts para que os handlers importem daqui
// sem fechar um ciclo com o resolvedor que os despacha.

import type {
  AttrKey,
  SkillKey,
  SenseKind,
  MovementMode,
  WeaponCategory,
  SpellTradition,
  ResolvedChoices,
  PendingChoice,
  BonusSource,
  Grant,
} from "../../types/grants";
import type { Power } from "../../types/powers";
import type { SpellDef } from "../constants/spells";
import type { SkillDef } from "../constants/skills";
import {
  type Modifier,
  isDeferred,
  splitTarget,
} from "./modifiers";
import {
  byKey,
  derived,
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

export const ALL_ATTRS: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];

// ─── Resultado agregado da resolução ──────────────────────────
export interface ResolvedGrants {
  // ─── A coleção ────────────────────────────────────────────────
  // Todo número que incide num alvo vive aqui: atributo, Defesa, perícia,
  // resistência, deslocamento, PV, PM e carga. Fonte da verdade.
  modifiers: Modifier[];
  // Isenção de penalidade de carga por modo. Fica fora de `modifiers` porque é
  // uma FLAG, não um número somado num alvo — e forçá-la a caber ali seria
  // repetir o erro que este arquivo acabou de desfazer.
  movementIgnoresLoad: Set<MovementMode>;

  // ─── Views derivadas de `modifiers` ───────────────────────────
  // Os campos abaixo não são escritos por handler nem fundidos pelo merge: são
  // recalculados por `projectViews` a partir de `modifiers`. Existem para que
  // o pipeline e a UI migrem no seu tempo, e saem quando o último consumidor
  // sair. Ver o SHAPE, onde estão marcados com `derived`.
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
  // A coleção de modificadores e a flag de carga — o que de fato se funde.
  modifiers: concat<Modifier>(),
  movementIgnoresLoad: unionSet<MovementMode>(),

  // Views: recalculadas de `modifiers` depois do merge, nunca fundidas.
  attributes: derived(() => ({})),
  resistances: derived(() => ({})),
  movement: derived(() => ({})),
  defenseBonus: derived(() => 0),
  pvFromGrants: derived(() => 0),
  pmFromGrants: derived(() => 0),
  carryCapacity: derived(() => 0),
  skillBonusFlat: derived(() => ({})),
  skillBonusUntrained: derived(() => 0),
  attrScalings: derived(() => []),
  skillAttrScalings: derived(() => []),
  typedBonuses: derived(() => ({ skill: {}, defense: {}, movement: {}, attribute: {} })),

  // Somas puras.
  bonusSpellsKnown: sum,
  healPerDie: sum,
  hasDivineSpellcasting: or,

  // Conjuntos: a mesma perícia treinada por duas fontes é uma perícia.
  skills: unionSet<SkillKey>(),
  proficiencies: unionSet<string>(),
  abilities: unionSet<string>(),

  // Override por magia: a última fonte vence (era um Object.assign em cadeia).
  spellCastingAttr: byKey<ResolvedGrants["spellCastingAttr"]>(last<AttrKey>()),

  // Listas: acumulam preservando ordem. A maioria é "recado para a próxima
  // fase" (attrScalings, conditionals) ou efeito de exibição (ataque, dano).
  senses: concat<ResolvedGrants["senses"][number]>(),
  items: concat<ResolvedGrants["items"][number]>(),
  grantedSpells: concat<string>(),
  castingAttrOverrides: concat<ResolvedGrants["castingAttrOverrides"][number]>(),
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
    modifiers: [],
    movementIgnoresLoad: new Set(),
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
  // As views não se fundem (são `derived` no SHAPE): a fusão junta os
  // `modifiers` das fontes e a projeção recalcula tudo por cima. É o que
  // garante que fundir raça + classe dê o MESMO resultado que resolver as duas
  // juntas, inclusive para o stacking por tipo — o ponto exato em que o
  // pipeline errava ao colapsar os baldes de cada fonte separadamente.
  return projectViews(combineInto(SHAPE, emptyResolved(), parts));
}

// ─── Projeção: modifiers → views antigas ──────────────────────
//
// Recalcula, a partir de `modifiers`, os campos que o pipeline e a UI ainda
// leem. É a ponte que permite migrar `resolveGrants` para o modelo unificado
// sem reescrever os consumidores no mesmo commit.
//
// A regra de stacking aplicada aqui é a de `totalFor` — deliberadamente a
// mesma, e por isso escrita como uma decomposição dela e não como uma segunda
// implementação: modificador sem tipo vai para o campo somado (ou para o de
// `max`, no deslocamento base), modificador com tipo vai para o balde daquele
// tipo guardando o maior, e valor adiado vai para a lista de escalas.
//
// Quando o último consumidor migrar para `totalFor`, esta função e as views
// que ela alimenta saem juntas.
export function projectViews(out: ResolvedGrants): ResolvedGrants {
  out.attributes = {};
  out.resistances = {};
  out.movement = {};
  out.defenseBonus = 0;
  out.pvFromGrants = 0;
  out.pmFromGrants = 0;
  out.carryCapacity = 0;
  out.skillBonusFlat = {};
  out.skillBonusUntrained = 0;
  out.attrScalings = [];
  out.skillAttrScalings = [];
  out.typedBonuses = { skill: {}, defense: {}, movement: {}, attribute: {} };

  const modoDe = (mode: string) =>
    (out.movement[mode as MovementMode] ??= {
      value: 0,
      bonus: 0,
      ignoreLoadPenalty: out.movementIgnoresLoad.has(mode as MovementMode),
    });

  for (const m of out.modifiers) {
    const [dominio, chave] = splitTarget(m.target);

    // Adiado: vira recado para a fase que tem os modificadores finais.
    if (isDeferred(m.value)) {
      const { attr, capByLevel } = m.value;
      if (dominio === "skill" && chave !== undefined) {
        out.skillAttrScalings.push({ skill: chave, attr, capByLevel });
      } else if (dominio === "pv" || dominio === "pm" || dominio === "defense" || dominio === "carry") {
        out.attrScalings.push({ target: dominio, attr, capByLevel });
      }
      continue;
    }
    const v = m.value;

    if (m.bonusType !== undefined) {
      // Com tipo: o balde daquele tipo guarda o MAIOR.
      switch (dominio) {
        case "skill":
          putTyped((out.typedBonuses.skill[chave!] ??= {}), m.bonusType, v);
          break;
        case "defense":
          putTyped(out.typedBonuses.defense, m.bonusType, v);
          break;
        case "movement":
          putTyped((out.typedBonuses.movement[chave as MovementMode] ??= {}), m.bonusType, v);
          break;
        case "attribute":
          putTyped((out.typedBonuses.attribute[chave as AttrKey] ??= {}), m.bonusType, v);
          break;
      }
      continue;
    }

    // Sem tipo: soma livre — exceto o deslocamento BASE, que é `max`.
    switch (dominio) {
      case "attribute":
        out.attributes[chave as AttrKey] = (out.attributes[chave as AttrKey] ?? 0) + v;
        break;
      case "defense":
        out.defenseBonus += v;
        break;
      case "pv":
        out.pvFromGrants += v;
        break;
      case "pm":
        out.pmFromGrants += v;
        break;
      case "carry":
        out.carryCapacity += v;
        break;
      case "resistance":
        out.resistances[chave!] = (out.resistances[chave!] ?? 0) + v;
        break;
      case "skill":
        if (m.onlyUntrained) out.skillBonusUntrained += v;
        else out.skillBonusFlat[chave!] = (out.skillBonusFlat[chave!] ?? 0) + v;
        break;
      case "movement": {
        const modo = modoDe(chave!);
        if (m.op === "max") modo.value = Math.max(modo.value, v);
        else modo.bonus += v;
        break;
      }
    }
  }

  // Um modo pode ter só a isenção de carga (sem nenhum número): ainda precisa
  // existir na view, senão a ficha perde a informação.
  for (const mode of out.movementIgnoresLoad) modoDe(mode);
  return out;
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
export function putTyped(bucket: Record<string, number>, bonusType: string, value: number): void {
  const atual = bucket[bonusType];
  bucket[bonusType] = atual === undefined ? value : max.merge(atual, value);
}

