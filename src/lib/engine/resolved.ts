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
  Scaled,
  Grant,
} from "../../types/grants";
import type { Predicate } from "./conditions";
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
  combineInto,
  concat,
  last,
  or,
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
  // Tipos de grant que o motor não reconheceu — dado que veio de fora do
  // TypeScript (JSON salvo, homebrew, API). Coletados em vez de derrubarem a
  // resolução; quem valida decide o que fazer com a lista.
  unknownGrantTypes: Set<string>;

  skills: Set<SkillKey>;
  proficiencies: Set<string>;
  senses: { sense: SenseKind; range?: number }[];
  abilities: Set<string>;
  items: { itemId: string; qty: number }[];
  grantedSpells: string[];
  bonusSpellsKnown: number;
  // Override de atributo-chave por magia: spellId → atributo. Vence override de tradição.
  spellCastingAttr: Record<string, AttrKey>;
  // Overrides de chave por tradição (a precedência é resolvida no pipeline).
  castingAttrOverrides: { scope: "arcana" | "divina" | "all"; attr: AttrKey }[];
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
  // Dados de dano desarmado declarados por poderes; o maior vence (weaponBonuses).
  unarmedDamageDice: string[];
  // Armas naturais concedidas (mordida, patas). Viram alvo de rolagem no dock.
  naturalWeapons: { name: string; damage: string; critMargin?: number; critMultiplier?: number }[];
  // Trocas de atributo aplicadas pelo pipeline (character.ts) a perícia/PV
  // específicos — ver Grant 'attributeSwap'.
  attributeSwaps: { scope: { kind: "skill"; skill: string } | { kind: "pv" }; from: AttrKey; to: AttrKey }[];
  // Parte B: condicionais ainda NÃO avaliados — o pipeline os resolve depois de
  // ter atributos finais/equipamento (CONDITIONS precisa do personagem derivado).
  conditionals: { when: string | Predicate; grants: Grant[] }[];
  // Ofertas de bônus para UMA rolagem (ver Grant 'rollOption'). NÃO entram em
  // `modifiers`: não são valores da ficha, são escolhas que a UI de rolagem
  // apresenta ao jogador na hora e esquece depois de usadas.
  rollOptions: { id: string; label: string; skills: string[] | SkillKey; value: Scaled; pmCost?: number }[];
  // Choices ainda sem seleção suficiente (para a UI cobrar do jogador).
  pendingChoices: PendingChoice[];
}

export interface ResolveContext {
  level: number;
  /**
   * De onde vieram os grants desta chamada — "Anão", "Guerreiro", "Espada
   * Longa". Carimbado em cada modificador produzido, e é o que faz o
   * `breakdown` conseguir dizer "+2 (armadura)" em vez de "+2 (?)".
   *
   * Grants que vêm de dentro de uma habilidade sobrescrevem com o id dela, que
   * é mais específico: o jogador quer ler "Esquiva", não "Guerreiro".
   */
  source?: string;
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
  unknownGrantTypes: unionSet<string>(),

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
  rollOptions: concat<ResolvedGrants["rollOptions"][number]>(),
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
    unknownGrantTypes: new Set(),
    skills: new Set(),
    proficiencies: new Set(),
    senses: [],
    abilities: new Set(),
    items: [],
    grantedSpells: [],
    bonusSpellsKnown: 0,
    spellCastingAttr: {},
    castingAttrOverrides: [],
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
    unarmedDamageDice: [],
    naturalWeapons: [],
    attributeSwaps: [],
    conditionals: [],
    rollOptions: [],
    pendingChoices: [],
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


