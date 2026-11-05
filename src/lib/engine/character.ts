// ============================================================
// PIPELINE DE DERIVAÇÃO DO PERSONAGEM (Motor de Grants)
// ============================================================
//
// Ordem estrita (cada passo lê a saída do anterior):
//   baseAttributes (input do jogador)
//   → finalAttributes = base + Σ grants 'attribute'
//   → modifiers (em T20, o atributo É o modificador)
//   → stats derivados (leem modifiers, nunca a base):
//       maxLoad · currentLoad · maxPm · skillModifiers · defense · CDs
//
// Regra global: "o mesmo atributo não acumula na mesma característica".

import {
  T,
  breakdown,
  closeDeferred,
  groupTotals,
  splitTarget,
  targetsOf,
  totalFor,
} from "./modifiers";
import type { Attributes, Race, Class, Item, Character } from "../../types/index";
import type { Grant, AttrKey, ResolvedChoices, PendingChoice, SpellTradition, MovementMode } from "../../types/grants";
import { ALL_SKILLS } from "../../types/grants";
import type { Power } from "../../types/powers";
import type { PoderesDaForja } from "../../types/forja";
import { ALL_POWERS, POWER_BY_ID } from "../data/powers";
import type { DevotionState } from "../../types/devotion";
import { fromStoreValue as getModifier } from "../character/attributeEntry";
import { SKILLS, SKILL_BY_NAME, RESISTANCE_SKILLS, skillTakesArmorPenalty } from "../constants/skills";
import type { SkillDef } from "../constants/skills";
import type { SpellDef } from "../constants/spells";
import type { ArmorCategory, CreationItem, CreationItemDef, EquipSlot } from "../constants/items";
import { CREATION_ITEMS } from "../constants/items";
import { type Size, SIZE_MODIFIER, sizeOfRace } from "../constants/sizes";
import { ORIGIN_BY_ID } from "../constants/origins";
import { resolveRaceGrants } from "../constants/raceGrants";
import type { OriginDef } from "../constants/origins";
import type { ArcanePath } from "../constants/classAbilities";
import { getClassAbilities, CLASS_SPELL_TRADITIONS, classSlug } from "../constants/classAbilities";
import { ALL_SCHOOLS, SPELLS } from "../constants/spells";
import {
  resolveGrants,
  maxPM,
  maxPV,
  maxCircle,
  skillBonus,
  classMaxCircle,
  classSpellsKnown,
  mergeResolved,
  type SpellProgression,
} from "./grants";
import type { ResolvedGrants } from "./grants";
import {
  evalCondition,
  isSituationalCondition,
  type ConditionContext,
} from "./conditions";
import { ABILITY_DEFS } from "../data/abilities";
import { getClassDef } from "../data/classes";
import { getDivindade } from "../data/divindades";
import {
  devotionGrants,
  deityWeapons,
  hasHolySymbol as inventoryHasHolySymbol,
  DIVINE_KEY_ATTR,
} from "./devotion";
import { DIVINDADE_BY_ID } from "../data/divindades";
import { tibaresSpaces } from "../character/tibares";

// ============================================================
// ADAPTADORES DE FONTES → Grant[] (inlined from sources.ts)
// ============================================================

// ─── Classe ───────────────────────────────────────────────────
// classLevel opcional (default 1): a partir do 2º nível, TODAS as classes do
// livro concedem "escolha um poder" a cada nível (19 escolhas, 2º–20º). Cada
// nível vira um {type:choice, query} próprio — reaproveita o mesmo mecanismo
// de pending-choices/drawer já usado por perícias e magias. A validação de
// Prerequisite acontece no picker (buildPickerOptions), não aqui.
//
// "Substituindo Poderes de Classe" (regra do livro): sempre que recebe um
// poder de classe, o jogador pode trocá-lo por um poder GERAL (combate,
// destino, magia ou tormenta) em vez de um da lista da própria classe. Por
// isso a query inclui as duas coisas — o filtro por sourceClasses do
// resolver só restringe poderes DE classe; poderes gerais (sem
// sourceClasses) sempre aparecem, então o picker já oferece as duas opções
// numa escolha só.
const GENERAL_POWER_CATEGORIES = ["combat", "destiny", "magic", "tormenta", "race", "group"];

export function classGrants(cls: Class, classLevel = 1): Grant[] {
  const grants: Grant[] = [];

  for (const profId of cls.proficiencies) {
    grants.push({ type: "proficiency", proficiencyId: profId });
  }

  const slug = classSlug(cls.name);
  for (let lvl = 2; lvl <= classLevel; lvl++) {
    grants.push({
      type: "choice",
      choiceId: `classe-poder-nivel-${lvl}`,
      pick: 1,
      options: [],
      query: {
        entity: "power",
        category: ["class", ...GENERAL_POWER_CATEGORIES],
        sourceClasses: [slug],
      },
    });
  }

  for (const ability of getClassAbilities(cls.name)) {
    if (ability.choiceType === "arcane-path") {
      grants.push({
        type: "choice",
        choiceId: ability.id,
        pick: 1,
        options: (ability.choiceOptions ?? []).map((opt) => ({
          type: "ability",
          abilityId: `${ability.id}:${opt.value}`,
        })),
      });
    } else if (ability.choiceType === "spell-schools") {
      grants.push({
        type: "choice",
        choiceId: ability.id,
        pick: ability.schoolPick ?? 3,
        options: ALL_SCHOOLS.map((school) => ({
          type: "spellAccess",
          traditions: ability.spellTraditions ?? ["arcana"],
          schools: [school],
        })),
      });
    } else {
      grants.push({ type: "ability", abilityId: ability.id });
    }
  }

  const directTraditions = CLASS_SPELL_TRADITIONS[classSlug(cls.name)];
  if (directTraditions) {
    grants.push({ type: "spellAccess", traditions: directTraditions });
  }

  return grants;
}

// ─── Origem ───────────────────────────────────────────────────
export function originGrants(origin: OriginDef): Grant[] {
  const grants: Grant[] = [...(origin.grants ?? [])];
  for (const itemName of origin.grantedItems) {
    grants.push({ type: "item", itemId: itemName });
  }
  return grants;
}

// ─── Extras concedidos pelo mestre ────────────────────────────
// Magia/poder que o personagem TEM sem gastar orçamento nenhum (a magia de
// assinatura liberada na mesa, o poder de recompensa). Entram pelo mesmo
// contrato de todo o resto: o poder vira `{ability}` (e portanto seus grants
// internos valem de verdade, incluindo a contagem por categoria), a magia vira
// `{spell}` — o mesmo grant que Orar/Truque Mágico usam pra cair em
// `resolved.grantedSpells`, que é o que a ficha e o dock de rolagem leem.
export function extrasGrants(args: { powers?: string[]; spells?: string[] }): Grant[] {
  return [
    ...(args.powers ?? []).map((abilityId): Grant => ({ type: "ability", abilityId })),
    ...(args.spells ?? []).map((spellId): Grant => ({ type: "spell", spellId })),
  ];
}

// ─── Item ─────────────────────────────────────────────────────
export function itemGrants(item: Item): Grant[] {
  const grants: Grant[] = [];
  const bonuses: [AttrKey, number][] = [
    ["str", item.strBonus], ["dex", item.dexBonus], ["con", item.conBonus],
    ["int", item.intBonus], ["wis", item.wisBonus], ["cha", item.chaBonus],
  ];
  for (const [attr, value] of bonuses) {
    if (value !== 0) grants.push({ type: "attribute", attr, value });
  }
  return grants;
}

// ─── Caminho do Arcanista ─────────────────────────────────────
export function arcanePathGrants(path: ArcanePath, focus?: string): Grant[] {
  const grants: Grant[] = [];
  if (path === "mago") {
    grants.push(
      { type: "item", itemId: "arcana-grimorio" },
      { type: "spell", bonusKnown: 1 },
      { type: "castingAttrOverride", scope: "arcana", attr: "int" },
    );
  } else if (path === "bruxo") {
    if (focus) grants.push({ type: "item", itemId: `arcana-foco:${focus}` });
    grants.push({ type: "castingAttrOverride", scope: "arcana", attr: "cha" });
  } else if (path === "feiticeiro") {
    grants.push({ type: "castingAttrOverride", scope: "arcana", attr: "cha" });
  }
  return grants;
}

// ─── Item de Criação ──────────────────────────────────────────
export function creationItemGrants(def: CreationItemDef): Grant[] {
  return def.grants ?? [];
}

// ─── Helper: proficiências soltas → grants ────────────────────
export function proficiencyGrants(ids: string[]): Grant[] {
  return ids.map((proficiencyId) => ({ type: "proficiency", proficiencyId }));
}

const ATTRS: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];

// Espaços de inventário ocupados por um item (T20). Default = 1.
function itemSpaces(item: { spaces?: number }): number {
  return item.spaces ?? 1;
}

// Soma os mods de uma lista de atributos contando CADA atributo UMA vez
// (regra: não somar o mesmo atributo duas vezes na mesma característica).
function sumUniqueAttrMods(attrs: AttrKey[], modifiers: Attributes): number {
  const seen = new Set<AttrKey>();
  let total = 0;
  for (const a of attrs) {
    if (seen.has(a)) continue;
    seen.add(a);
    total += modifiers[a];
  }
  return total;
}

// Resolve a chave de conjuração por tradição.
// Precedência: override de fonte > default de classe > default de tradição.
function resolveCastingKey(
  resolved: ResolvedGrants,
  classKey: AttrKey | undefined,
  classTradition: SpellTradition | undefined
): { arcana: AttrKey; divina: AttrKey } {
  const key = { arcana: "int" as AttrKey, divina: DIVINE_KEY_ATTR as AttrKey };
  if (classTradition && classKey) key[classTradition] = classKey;
  for (const ov of resolved.castingAttrOverrides) {
    if (ov.scope === "all") { key.arcana = ov.attr; key.divina = ov.attr; }
    else key[ov.scope] = ov.attr;
  }
  return key;
}

// Peça de proteção equipada (armadura ou escudo).
export interface ArmorPiece {
  defenseBonus: number;
  armorPenalty: number;
  armorCategory?: ArmorCategory;
  // Pontos de Destreza que a armadura deixa somar na Defesa. Só importa nas
  // pesadas, que por regra não aplicam Des (padrão 0); a melhoria Delicada
  // libera 1 e o mitral, até 2. Ver dexNaDefesa.
  dexCap?: number;
}

// Destreza que entra na Defesa. Armadura pesada não aplica Des: o bônus fica
// limitado a `dexCap` (padrão 0) e Des negativa não é aplicada. Leve, escudo ou
// nenhuma armadura: a Destreza inteira.
export function dexNaDefesa(dexMod: number, armor?: ArmorPiece | null): number {
  if (armor?.armorCategory !== "pesada") return dexMod;
  return Math.min(Math.max(dexMod, 0), armor.dexCap ?? 0);
}

// ─── Entrada do pipeline (slice relevante do estado) ──────────
export interface DeriveInput {
  baseScores: Record<AttrKey, number>;   // input do jogador (escala D&D)
  level: number;
  pvClasses?: { pvBase: number; pvPerLevel: number; level: number }[];
  pmClasses: { pmPerLevel: number; level: number }[];
  pmAttr: AttrKey;                        // atributo de conjuração/PM
  grants: Grant[];                        // de todas as fontes (sem rótulo)
  /**
   * As mesmas fontes, com nome. Somam-se a `grants` — o total é a fusão de tudo
   * que for passado, sem regra de precedência para lembrar.
   *
   * A diferença é só de RÓTULO: cada fonte é resolvida com o seu nome, que
   * viaja até o `source` de cada modificador e permite à ficha dizer de onde
   * veio cada parcela. Resolver por fonte e fundir dá o mesmo que resolver
   * tudo junto — é a lei do homomorfismo, e é o que torna isto seguro.
   */
  grantSources?: FonteDeGrants[];
  resolvedChoices: ResolvedChoices;
  trainedSkills: Set<string>;
  inventory: { spaces?: number; category?: string }[];   // mochila + equipados
  tibares: number;                        // 1000 Tibares = 1 espaço
  hasMochila: boolean;                    // Mochila de Aventureiro → +2 carga
  // Armadura/escudo equipados (mecânica T20). null/ausente = nenhum.
  equippedArmor?: ArmorPiece | null;
  equippedShield?: ArmorPiece | null;
  size?: Size;                            // padrão "Médio" (derivado da raça)
  // Parte E: progressão de magias da classe (círculo máx + conhecidas por nível).
  // Ausente → cai no maxCircle genérico por nível.
  spellProgression?: SpellProgression;
  // Tradição de conjuração da classe primária (para a chave default por tradição).
  classSpellTradition?: SpellTradition;
  // ─── Catálogos injetados ──────────────────────────────────────
  //
  // O motor é um resolvedor puro: o que existe no mundo é entrada, não algo que
  // ele saiba de cor. `powerCatalog` já era injetado; os três abaixo eram fixos
  // nas constantes do módulo, o que significava que conteúdo de fora do repo —
  // um item de homebrew, uma magia de suplemento — não tinha por onde entrar,
  // mesmo com `ResolveContext` já sabendo recebê-los.
  //
  // Ausente = o catálogo do livro básico, que é o que 100% das chamadas de hoje
  // querem. Presente = aquele exato conjunto, sem união implícita: se o
  // chamador quiser o do livro MAIS o dele, ele que junte — o motor adivinhar
  // isso esconderia de onde veio cada efeito.
  powerCatalog?: Power[];
  itemCatalog?: Record<string, CreationItemDef>;
  spells?: SpellDef[];
  skills?: Record<string, SkillDef>;
  // Arma(s) preferida(s) da divindade, já resolvidas para nomes do catálogo
  // (ver engine/devotion.ts::deityWeapons). Alimentam o coringa DEITY_WEAPON
  // dos poderes "…com a arma preferida da sua divindade". Ausente = sem
  // devoção → esses poderes não casam com arma nenhuma.
  deityWeapons?: string[] | "todas";
  // Habilidades ATIVAS ligadas agora (Golpe Divino, etc.). Estado efêmero de
  // jogo, não de ficha: enquanto ligado, os grants da habilidade entram na
  // derivação e aparecem nas rolagens. Ausente = nenhuma ligada.
  activeToggles?: string[];
}

export interface DerivedCharacter {
  baseAttributes: Attributes;
  finalAttributes: Attributes;
  modifiers: Attributes;
  maxLoad: number;
  maxLoadCeiling: number;   // teto absoluto = 2 × limite
  currentLoad: number;
  overloaded: boolean;
  maxPv: number;
  maxPm: number;
  // 0 = não acessa círculos (truques só). Vem da progressão da classe (Parte E)
  // quando disponível, senão do seletor genérico por nível.
  maxCircle: 0 | 1 | 2 | 3 | 4 | 5;
  spellsKnown: number | null;   // nº de magias conhecidas (null = sem progressão)
  skillModifiers: Record<string, number>;
  // Perícias treinadas (classe + INT + Versátil + origem…), pré-filtragem de
  // colisão — mesma fonte que alimenta skillModifiers. Exposta pra ficha
  // marcar visualmente quais perícias são treinadas (bolinha dourada).
  trainedSkills: Set<string>;
  defense: number;
  // Composição da Defesa (para o tooltip da Ficha Final).
  /**
   * As parcelas de "outros" da Defesa, uma por fonte, já com nome legível.
   * `other` continua sendo a soma delas — quem só quer o número não muda.
   */
  defenseParts: { value: number; label: string; bonusType?: string }[];
  defenseBreakdown: {
    base: number; dex: number; armor: number; shield: number; other: number;
  };
  // Penalidade de armadura/escudo e situação de proficiência.
  armorPenalty: number;
  armorProficient: boolean;
  attackPenalty: number;      // penalidade de ataque do não-proficiente
  overloadPenalty: number;    // penalidade de sobrecarga (coexiste c/ armadura)
  size: Size;
  sizeModifier: { stealth: number; maneuver: number }; // tamanho: Furtividade e manobras (NÃO afeta a Defesa)
  // Deslocamento efetivo (metros) por modo, já com bônus de poderes/origem e a
  // redução por armadura pesada/sobrecarga. `walk` é o número da ficha.
  displacement: Displacement;
  cd: (attr: AttrKey) => number;
  // Chave de conjuração resolvida por tradição (precedência no resolveCastingKey).
  castingKeyAttr: { arcana: AttrKey; divina: AttrKey };
  castingCd: { arcana: number; divina: number };
  spellCastingAttr: Record<string, AttrKey>;   // override por magia (UI da lista)
  // Aliases de compatibilidade (consumidores legados de Devoção).
  divineKeyAttr: AttrKey;
  divineCd: number;
  hasDivineSpellcasting: boolean;
  // Resistências efetivas (grants fixos + condicionais ativos).
  resistances: Record<string, number>;
  // Parte B: bônus situacionais (alvo/ambiente: vs-tipo:*, subterrâneo…) — NÃO
  // somados fixo; a ficha os mostra para o jogador aplicar quando a situação ocorre.
  situationalBonuses: { when: string; grants: Grant[] }[];
  resolved: ResolvedGrants;
  pendingChoices: PendingChoice[];
  // Perda de Carisma por poderes da Tormenta (já aplicada em finalAttributes.cha
  // acima — exposta aqui só para transparência/depuração na ficha).
  tormentaCharismaPenalty: number;
  // Contagem de poderes já adquiridos por categoria — exposta para a ficha
  // resolver Scaled.porOutroPoderDaCategoria em previews (ex.: descreveGrant).
  categoryCounts: Record<string, number>;
}

// ─── Deslocamento ─────────────────────────────────────────────
// Base por tamanho quando NENHUMA fonte declara um `movement` base: Médio e
// Grande andam 9m; Pequeno e Minúsculo, 6m. Raças que fogem da regra já
// declaram o próprio base (Anão 6m, Elfo 12m, Goblin "Peste Esguia" 9m).
const BASE_WALK_BY_SIZE: Record<Size, number> = {
  "Minúsculo": 6,
  "Pequeno": 6,
  "Médio": 9,
  "Grande": 9,
  "Enorme": 9,
  "Colossal": 9,
};

// Redução por armadura pesada ou excesso de carga. Uma coisa só: é a mesma
// redução que o Anão ignora ("não é reduzido por uso de armadura ou excesso de
// carga"), então usar armadura pesada E estar sobrecarregado não desconta duas
// vezes. Magnitude ainda não conferida contra o livro (ver docs/content-gaps.md).
const HEAVY_LOAD_SPEED_PENALTY = 3;
// Sobrecarregado: penalidade de armadura –5 (Riqueza e Moedas, Tormenta20).
const OVERLOAD_ARMOR_PENALTY = 5;

export interface Displacement {
  walk: number;                 // valor final exibido na ficha
  base: number;                 // base da raça/tamanho
  bonus: number;                // soma dos bônus (poderes, origem)
  penalty: number;              // redução aplicada (0 quando ignorada)
  ignoresPenalty: boolean;      // Anão: armadura/carga não reduzem
  // Modos alternativos concedidos por raça/poder (voo, natação, escalada),
  // já com seus próprios bônus. Ausentes quando ninguém concede.
  others: { mode: MovementMode; value: number }[];
}

// Conta poderes já adquiridos por categoria (Grant.abilityId → Power.category),
// ANTES de resolver — usado por Scaled.porOutroPoderDaCategoria (escalas dos
// poderes da Tormenta) e pela penalidade de Carisma (ver deriveCharacter).
// Escaneia os grants flat + as escolhas já feitas (resolvedChoices); não expande
// grantBundle/choice estáticos recursivamente (cobre o caminho real: um poder
// chega como { type:'ability' } direto ou como opção escolhida de um choice).
function countPowerCategories(
  grants: Grant[],
  resolvedChoices: ResolvedChoices,
  abilityDefs: AbilityDefMap
): Record<string, number> {
  const counts: Record<string, number> = {};
  const seen = new Set<string>();
  function visit(gs: Grant[]): void {
    for (const g of gs ?? []) {
      if (g === null || typeof g !== "object") continue;
      if (g.type === "ability") {
        // Livro primeiro (vale mesmo sem catálogo injetado, como sempre
        // valeu); o catálogo injetado cobre o que não é do livro — um poder
        // da Tormenta feito na Forja conta para as escalas como os outros.
        const category = POWER_BY_ID[g.abilityId]?.category ?? abilityDefs[g.abilityId]?.category;
        if (category && !seen.has(g.abilityId)) {
          seen.add(g.abilityId);
          counts[category] = (counts[category] ?? 0) + 1;
        }
      } else if (g.type === "grantBundle" || g.type === "conditional") {
        visit(g.grants);
      }
    }
  }
  visit(grants);
  for (const chosen of Object.values(resolvedChoices)) visit(chosen);
  return counts;
}

// Uma escolha é identificada pelo choiceId — é essa a chave de
// `resolvedChoices`. Se a mesma escolha chega duas vezes na fila (o mesmo
// grant vindo de duas fontes, ou um conditional ativo que repete um grant
// fixo), são o MESMO pedido ao jogador: resolver uma resolve as duas. Manter
// as cópias só inflava o contador do FAB e a fila de bolinhas do drawer.
// Preserva a primeira ocorrência (ordem de resolução das fontes).
function dedupePendingChoices(choices: PendingChoice[]): PendingChoice[] {
  const seen = new Set<string>();
  return choices.filter((c) => {
    if (seen.has(c.choiceId)) return false;
    seen.add(c.choiceId);
    return true;
  });
}

// ─── Catálogo de habilidades: montado uma vez, não por derivação ──
//
// O resolvedor precisa de um mapa id → grants que una as habilidades de raça e
// classe (ABILITY_DEFS, 235 chaves) ao catálogo de poderes (ALL_POWERS, 854).
// Os dois são constantes de módulo — a união é sempre a mesma —, mas era
// remontada a cada derivação, com `{ ...ABILITY_DEFS, ...poderes }`.
//
// Isso custava 15,7 ms. Medido: 94% do custo total de derivar um personagem, e
// um quadro inteiro a 60fps por clique de toggle. Espalhar centenas de chaves
// num objeto novo joga o objeto em modo dicionário no V8 e cada propriedade
// vira uma escrita megamórfica; o profiler mostrava 70% em tempo próprio do
// pipeline e outros 27% em coleta de lixo, sem nada aparecer no motor de
// grants — o gargalo não era resolver, era montar a mesa antes de resolver.
//
// WeakMap porque a chave é o próprio array do catálogo: quem passar um
// catálogo diferente (um teste com um subconjunto) ganha o seu, e nenhum deles
// segura memória depois de descartado. O laço em vez do spread mantém o miss
// barato (~0,4 ms em vez de 15,7).
//
// Protótipo nulo por precaução, já que as chaves são ids vindos de dado — um
// poder chamado "toString" não encontra uma função herdada. Medido: hoje isso
// não é load-bearing, porque o resolvedor só lê `.grants` e a busca falharia de
// forma segura mesmo num objeto comum.
const SEM_CATALOGO: Power[] = [];
type AbilityDefMap = Record<string, { grants?: Grant[]; type?: string; name?: string; category?: string }>;
const abilityDefsCache = new WeakMap<object, AbilityDefMap>();

function abilityDefsFor(powerCatalog: Power[] | undefined): AbilityDefMap {
  const catalogo = powerCatalog ?? SEM_CATALOGO;
  const emCache = abilityDefsCache.get(catalogo);
  if (emCache) return emCache;
  const mapa: AbilityDefMap = Object.assign(Object.create(null), ABILITY_DEFS);
  for (const p of catalogo) {
    mapa[p.id] = { grants: p.grants, type: p.activation, name: p.name, category: p.category };
  }
  abilityDefsCache.set(catalogo, mapa);
  return mapa;
}

// Traduz o `source` de um modificador para o nome que o jogador lê.
//
// `source` é o ID da habilidade quando o efeito veio de uma (e precisa ser: o
// `damageDiceUpgrade` casa por ele), mas "duro-como-pedra" não é o que se
// mostra num tooltip. Fonte que já é rótulo — "Anão", "Armadura de Couro" —
// passa direto: não está no catálogo de habilidades e não deveria estar.
function nomeDaFonte(source: string | undefined, abilityDefs: AbilityDefMap): string {
  if (!source) return "Outros";
  // O catálogo injetado entra por último: é ele que conhece os poderes da
  // Forja ("forja:<uuid>" não é nome que se mostre).
  return ABILITY_DEFS[source]?.name ?? POWER_BY_ID[source]?.name ?? abilityDefs[source]?.name ?? source;
}

// ─── Fase CONDICIONAL ─────────────────────────────────────────
// Avalia as condições AGORA, que atributos finais e equipamento existem.
//
// Um conditional intrínseco ("sem armadura pesada") vira bônus fixo se a
// condição for verdadeira. Um situacional ("contra mortos-vivos", "no
// subterrâneo") NÃO soma: vira linha informativa na ficha, porque depende de
// algo que só a mesa sabe.
//
// No fim, as duas fontes viram UMA. Isto já foi ~30 linhas fundindo campo a
// campo — deslocamento, resistências, perícias, itens, magias —, uma terceira
// cópia da regra de fusão que já existia no resolvedor e no merge. E ela tinha
// divergido: a Defesa colapsava os baldes tipados de CADA fonte antes de somar,
// então dois bônus "esquiva" de fontes diferentes acumulavam (+2 e +3 davam +5
// em vez de +3), enquanto a mesma situação em perícia acertava porque ali a
// fusão vinha antes. `mergeResolved` é a regra num lugar só.
export interface Condicionais {
  /** Bônus que dependem da cena — exibidos, nunca somados. */
  situationalBonuses: { when: string; grants: Grant[] }[];
  /** Base + condicionais ativos, já fundidos. */
  total: ResolvedGrants;
}

export function faseCondicional(args: {
  level: number;
  size: Size;
  modifiers: Attributes;
  equipamento: Pick<Equipamento, "armor" | "shield">;
  resolved: ResolvedGrants;
  resolveCtx: Parameters<typeof resolveGrants>[1];
}): Condicionais {
  const { level, size, modifiers, equipamento, resolved, resolveCtx } = args;
  const condCtx: ConditionContext = {
    level,
    size,
    modifiers,
    equippedArmorCategory: equipamento.armor?.armorCategory ?? null,
    hasShield: !!equipamento.shield,
    proficiencies: resolved.proficiencies,
    abilities: resolved.abilities,
  };

  const situationalBonuses: { when: string; grants: Grant[] }[] = [];
  const ativos: Grant[] = [];
  for (const c of resolved.conditionals) {
    // Só chave pode ser situacional (o guarda estreita `when` para string), e é
    // a chave que a ficha exibe: "no subterrâneo", "contra mortos-vivos".
    if (isSituationalCondition(c.when)) situationalBonuses.push({ when: c.when, grants: c.grants });
    else if (evalCondition(c.when, condCtx)) ativos.push(...c.grants);
  }

  // Os condicionais ativos passam pelo MESMO motor (nível/escolhas/abilities).
  return { situationalBonuses, total: mergeResolved([resolved, resolveGrants(ativos, resolveCtx)]) };
}

// ─── Fase ATRIBUTOS ───────────────────────────────────────────
// Fecha os modificadores finais: pontuação base do jogador, mais os grants de
// atributo, menos a penalidade de Carisma da Tormenta. A partir daqui existe
// "o Carisma do personagem", e tudo que depende de atributo pode ser calculado.
//
// Em T20 o atributo final É o modificador — por isso `modifiers` é uma cópia de
// `finalAttributes`, e não uma segunda conta.
export interface AtributosDaFicha {
  baseAttributes: Attributes;
  finalAttributes: Attributes;
  modifiers: Attributes;
}

export function faseAtributos(
  baseScores: DeriveInput["baseScores"],
  modificadoresBase: Parameters<typeof totalFor>[0],
  tormentaCharismaPenalty: number
): AtributosDaFicha {
  const baseAttributes = {} as Attributes;
  const finalAttributes = {} as Attributes;
  for (const a of ATTRS) {
    baseAttributes[a] = getModifier(baseScores[a]);
    finalAttributes[a] =
      baseAttributes[a] +
      totalFor(modificadoresBase, T.attribute(a)) -
      (a === "cha" ? tormentaCharismaPenalty : 0);
  }
  return { baseAttributes, finalAttributes, modifiers: { ...finalAttributes } };
}

// ─── Fase CARGA ───────────────────────────────────────────────
// Limite de espaços (ajustado por tamanho), o que está sendo carregado, e se
// há sobrecarga.
//
// Fica ENTRE a fase de atributos e a condicional, e isso é deliberado: a carga
// fecha os adiados usando só os modificadores BASE, porque um condicional
// ativo não altera espaços de carga hoje. Se um dia alterar, esta fase muda de
// lugar — e é por isso que ela é uma função, e não um trecho no meio de 300
// linhas.
//
// Montaria, veículo e parceiro não pesam na mochila: o que eles carregam é
// carregado por eles.
const CARREGADO_POR_FORA = new Set(["companion", "mount", "vehicle"]);

export interface Carga {
  size: Size;
  maxLoad: number;
  maxLoadCeiling: number;
  currentLoad: number;
  overloaded: boolean;
  /** Coexiste com a penalidade de armadura — as duas somam UMA vez. */
  overloadPenalty: number;
}

export function faseCarga(
  input: Pick<DeriveInput, "size" | "hasMochila" | "inventory" | "tibares" | "level">,
  modifiers: Attributes,
  modificadoresBase: Parameters<typeof closeDeferred>[0]
): Carga {
  const size: Size = input.size ?? "Médio";

  // Os espaços extras de poder (Mochileiro, Costas Largas, Inventário
  // Organizado) entram ANTES do fator de tamanho, como o bônus da mochila.
  const carryFromGrants = totalFor(
    closeDeferred(modificadoresBase, modifiers, input.level),
    T.carry
  );
  // Livro: 10 espaços + 2 por ponto de Força (ou –1 por ponto de Força
  // NEGATIVA). O tamanho da criatura não altera a capacidade.
  const strCarga = modifiers.str >= 0 ? 2 * modifiers.str : modifiers.str;
  const maxLoad = 10 + strCarga + (input.hasMochila ? 2 : 0) + carryFromGrants;

  const spacesUsed = input.inventory
    .filter((it) => !CARREGADO_POR_FORA.has(it.category ?? ""))
    .reduce((sum, it) => sum + itemSpaces(it), 0);
  const currentLoad = spacesUsed + tibaresSpaces(input.tibares);
  const overloaded = currentLoad > maxLoad;

  return {
    size,
    maxLoad,
    maxLoadCeiling: 2 * maxLoad,
    currentLoad,
    overloaded,
    overloadPenalty: overloaded ? OVERLOAD_ARMOR_PENALTY : 0,
  };
}

// ─── Fase EQUIPAMENTO ─────────────────────────────────────────
// Armadura e escudo: o que eles somam na Defesa, o que penalizam, e se o
// personagem tem proficiência para usá-los. Depende só do equipado e das
// proficiências resolvidas — nada de atributo final, nada de condicional.
export interface Equipamento {
  armor: ArmorPiece | null;
  shield: ArmorPiece | null;
  armorDefBonus: number;
  armorPenalty: number;
  armorProficient: boolean;
  /** Não-proficiente: a penalidade também atinge ataque (e Reflexos). */
  attackPenalty: number;
}

const PROF_DA_CATEGORIA: Record<ArmorCategory, string> = {
  leve: "light-armor", pesada: "heavy-armor", escudo: "shields",
};

export function faseEquipamento(
  input: Pick<DeriveInput, "equippedArmor" | "equippedShield">,
  proficiencias: ReadonlySet<string>
): Equipamento {
  const armor = input.equippedArmor ?? null;
  const shield = input.equippedShield ?? null;
  const armorPenalty = (armor?.armorPenalty ?? 0) + (shield?.armorPenalty ?? 0);
  const semProf = (p: ArmorPiece | null) =>
    !!p?.armorCategory && !proficiencias.has(PROF_DA_CATEGORIA[p.armorCategory]);
  const armorProficient = !semProf(armor) && !semProf(shield);
  return {
    armor,
    shield,
    armorDefBonus: (armor?.defenseBonus ?? 0) + (shield?.defenseBonus ?? 0),
    armorPenalty,
    armorProficient,
    attackPenalty: armorProficient ? 0 : armorPenalty,
  };
}

// ─── Fase DESLOCAMENTO ────────────────────────────────────────
// Base (o maior dos grants de base, ou o padrão do tamanho) + bônus somados
// (Atlético, Mensageiro, Fúria da Savana…) − redução por armadura pesada ou
// sobrecarga. Antes de existir, a ficha exibia 9m fixo e todo grant de
// movimento morria no resolvedor.
//
// Base e bônus saem dos GRUPOS do mesmo alvo: base é o grupo `max` (absoluto —
// entre o 6m do Anão e o 12m do Elfo vale o maior), bônus é o resto.
export function faseDeslocamento(args: {
  size: Size;
  mods: Parameters<typeof groupTotals>[0];
  total: ResolvedGrants;
  overloaded: boolean;
  armorCategory: ArmorCategory | undefined;
}): Displacement {
  const { size, mods, total, overloaded, armorCategory } = args;
  const walk = groupTotals(mods, T.movement("walk"));
  const walkBase = walk.absolute > 0 ? walk.absolute : BASE_WALK_BY_SIZE[size];
  const walkBonus = walk.additive + walk.typed;
  const ignoresPenalty = total.movementIgnoresLoad.has("walk");
  const penalty =
    !ignoresPenalty && (overloaded || armorCategory === "pesada")
      ? HEAVY_LOAD_SPEED_PENALTY
      : 0;
  return {
    walk: Math.max(0, walkBase + walkBonus - penalty),
    base: walkBase,
    bonus: walkBonus,
    penalty,
    ignoresPenalty,
    others: (["fly", "swim", "climb"] as const)
      .map((mode) => ({ mode, t: groupTotals(mods, T.movement(mode)) }))
      .filter(({ mode, t }) => t.total !== 0 || total.movementIgnoresLoad.has(mode))
      .map(({ mode, t }) => ({ mode: mode as MovementMode, value: t.total })),
  };
}

// ─── O pipeline (puro) ────────────────────────────────────────
//
// Existe uma ORDEM aqui, e ela não é arbitrária: cada fase só pode ler o que a
// anterior já produziu. Antes ela era implícita, comunicada por comentário e
// pela esperança de que quem mexesse lembrasse — o motor empacotava "some seu
// Carisma na Defesa" numa lista à parte e confiava que alguém lá fora fosse
// somá-la. Quem esquecesse não recebia erro: o bônus simplesmente sumia.
//
//   BASE        resolve os grants. Nada aqui pode depender de atributo final —
//               e não consegue: um valor que dependa sai como marcador adiado,
//               que `totalFor` se recusa a contar. A regra é do TIPO, não do
//               costume.
//   ATRIBUTOS   fecha os modificadores finais (base T20 + modifiers de
//               atributo − penalidade da Tormenta). A partir daqui existe
//               "o Carisma do personagem".
//   CONDICIONAL avalia CONDITIONS (precisa de atributos, equipamento, tamanho,
//               proficiências), resolve os grants ativos pelo MESMO motor e
//               funde as duas fontes numa só — `mergeResolved`.
//   DERIVADA    `closeDeferred`: os marcadores viram números. Só agora um
//               valor adiado participa do stacking como qualquer outro.
//   EXIBIÇÃO    totais: PV, PM, Defesa, perícias, deslocamento, carga.
//
// Carga é a exceção declarada: é calculada entre ATRIBUTOS e CONDICIONAL,
// porque sempre foi — um condicional ativo não altera espaços de carga hoje.
export function deriveCharacter(input: DeriveInput): DerivedCharacter {
  // ── Fase BASE ────────────────────────────────────────────────
  // abilityDefs → expansão recursiva de `ability` (Parte A); trainedSkills →
  // filtragem de colisão de perícia em choices (Parte F).
  const abilityDefs = abilityDefsFor(input.powerCatalog);
  const todosOsGrants = [
    ...input.grants,
    ...(input.grantSources ?? []).flatMap((f) => f.grants),
  ];
  const categoryCounts = countPowerCategories(todosOsGrants, input.resolvedChoices ?? {}, abilityDefs);
  // Círculo máximo: só depende de nível × progressão da classe, então pode ser
  // calculado ANTES de resolver os grants — é o que permite a query
  // "qualquer magia de círculo que você possa lançar" (Conhecimento Mágico).
  const computedMaxCircle = input.spellProgression
    ? classMaxCircle(input.spellProgression, input.level)
    : maxCircle(input.level);
  const resolveCtx = {
    level: input.level,
    resolvedChoices: input.resolvedChoices,
    abilityDefs,
    activeToggles: input.activeToggles,
    trainedSkills: input.trainedSkills,
    powerCatalog: input.powerCatalog,
    itemCatalog: input.itemCatalog ?? CREATION_ITEMS,
    spells: input.spells ?? SPELLS,
    skills: input.skills ?? SKILL_BY_NAME,
    categoryCounts,
    maxCircle: computedMaxCircle,
    deityWeapons: input.deityWeapons,
  };
  // Cada fonte resolvida com o próprio nome, e o todo fundido pelo monoide. Sem
  // fontes rotuladas isto é exatamente `resolveGrants(input.grants, ctx)`.
  const resolved = mergeResolved([
    resolveGrants(input.grants, resolveCtx),
    ...(input.grantSources ?? []).map((f) =>
      resolveGrants(f.grants, { ...resolveCtx, source: f.label })
    ),
  ]);

  // Perda de Carisma por poderes da Tormenta (regra do grupo, não um Grant
  // específico — ver docs/poderes-gaps-engine.md P0#2). Fórmula validada contra
  // a progressão explícita de Afinidade com a Tormenta no livro (1/3/5/7/9/11
  // poderes → Car inalterada/–1/–2/–3/–4/–5): perda = 1 + floor((outros)/2),
  // outros = total−1 (ou total−2 com Afinidade, que isenta o 1º poder).
  const tormentaPowerCount = categoryCounts["tormenta"] ?? 0;
  const hasAfinidadeTormenta = resolved.abilities.has("aharadak-afinidade-com-tormenta");
  const tormentaAdjusted = hasAfinidadeTormenta
    ? Math.max(0, tormentaPowerCount - 1)
    : tormentaPowerCount;
  const tormentaCharismaPenalty =
    tormentaAdjusted === 0 ? 0 : 1 + Math.floor((tormentaAdjusted - 1) / 2);

  // ── Fase ATRIBUTOS ───────────────────────────────────────────
  const { baseAttributes, finalAttributes, modifiers } = faseAtributos(
    input.baseScores,
    resolved.modifiers,
    tormentaCharismaPenalty
  );

  // ── Fase CARGA (e o tamanho, que ela determina) ───────────────
  const { size, maxLoad, maxLoadCeiling, currentLoad, overloaded, overloadPenalty } =
    faseCarga(input, modifiers, resolved.modifiers);
  const sizeData = SIZE_MODIFIER[size];

  // Base de PM da classe + atributo-chave. Grants de PM (pmFromGrants) e escalas
  // por atributo são somados após resolver os condicionais (ver maxPm abaixo).
  const maxPmBase = maxPM(input.pmClasses, modifiers[input.pmAttr]);

  // ── Fase EQUIPAMENTO ──────────────────────────────────────────
  const { armor, shield, armorDefBonus, armorPenalty, armorProficient, attackPenalty } =
    faseEquipamento(input, resolved.proficiencies);

  // ── Fase CONDICIONAL ─────────────────────────────────────────
  const { situationalBonuses, total } = faseCondicional({
    level: input.level,
    size,
    modifiers,
    equipamento: { armor, shield },
    resolved,
    resolveCtx,
  });

  // ── Fase DERIVADA: os adiados viram números ──────────────────
  // Os modificadores finais existem desde a fase de atributos; é aqui que
  // "soma seu Carisma na Defesa" deixa de ser um marcador. Depois disto, um
  // valor adiado participa do stacking como qualquer outro — antes ele
  // trafegava numa lista paralela e era somado por fora, escapando da regra.
  const mods = closeDeferred(total.modifiers, modifiers, input.level);

  // ── Fase DESLOCAMENTO ─────────────────────────────────────────
  const displacement = faseDeslocamento({
    size,
    mods,
    total,
    overloaded,
    armorCategory: armor?.armorCategory,
  });

  // ── Fase EXIBIÇÃO ────────────────────────────────────────────
  // Trocas de atributo (Grant 'attributeSwap') — hoje só perícia e PV têm um
  // cálculo concreto para interceptar (ataque/dano ainda não têm resolvedor
  // de rolagem — ver docs/poderes-gaps-engine.md P1#3).
  const allAttributeSwaps = total.attributeSwaps;
  const pvAttrSwap = allAttributeSwaps.find((s) => s.scope?.kind === "pv");
  const pvAttr: AttrKey = pvAttrSwap ? pvAttrSwap.to : "con";
  const skillAttrOverride: Partial<Record<string, AttrKey>> = {};
  for (const s of allAttributeSwaps) {
    if (s.scope?.kind === "skill") skillAttrOverride[s.scope.skill] = s.to;
  }

  // Escalas por atributo (Scaled { attr } / { attrCappedByLevel }) — resolvidas
  // AGORA, que os modifiers finais existem. capByLevel → min(mod, nível).
  // Vêm dos grants fixos e dos condicionais ativos.
  const maxPv = maxPV(input.pvClasses ?? [], modifiers[pvAttr]) + totalFor(mods, T.pv);
  // PM final: base (classe+chave) + grants de PM + escalas por atributo
  // (ex.: Totem Espiritual "+Sab no total de PM").
  const maxPm = maxPmBase + totalFor(mods, T.pm);
  const effectiveDefenseBonus = totalFor(mods, T.defense);
  const effectiveResistances: Record<string, number> = {};
  for (const alvo of targetsOf(mods)) {
    const [dominio, tipo] = splitTarget(alvo);
    if (dominio === "resistance" && tipo) effectiveResistances[tipo] = totalFor(mods, alvo);
  }
  // Perícias: floor(nível/2) + mod + treino − penalidades combinadas.
  // FOR/DES (exceto resistências) sofrem armadura + sobrecarga, somadas UMA vez.
  const strDexPenalty = armorPenalty + overloadPenalty;
  const skillModifiers: Record<string, number> = {};
  for (const sk of SKILLS) {
    const trained = input.trainedSkills.has(sk.name) || total.skills.has(sk.name);
    let mod = skillBonus({ level: input.level, attrMod: modifiers[skillAttrOverride[sk.name] ?? sk.attr], trained });
    const isResistance = (RESISTANCE_SKILLS as readonly string[]).includes(sk.name);
    if (skillTakesArmorPenalty(sk) && !isResistance) mod -= strDexPenalty;
    if (sk.name === "Furtividade") mod += sizeData.stealth;
    // Reflexos (resistência) só é penalizado quando não-proficiente.
    if (sk.name === "Reflexos" && !armorProficient) mod -= armorPenalty;
    // Bônus numéricos: a perícia nomeada mais o coringa "*" (bônus que vale em
    // qualquer teste). O stacking — sem tipo soma, mesmo tipo vale o maior, e o
    // coringa restrito a não-treinadas — está todo em totalFor; aqui só se diz
    // QUAIS alvos contam. Um conditional intrínseco já avaliado como verdadeiro
    // entra junto porque `mods` vem da fusão das duas fontes; os situacionais
    // nunca chegam aqui (viram linha de bônus situacional na ficha).
    mod +=
      totalFor(mods, T.skill(sk.name), { trained }) +
      totalFor(mods, T.skill(ALL_SKILLS), { trained });
    skillModifiers[sk.name] = mod;
  }

  // Defesa: 10 + DES (dedupe) + armadura + escudo + outros (grants) + tamanho.
  // DES por padrão; um bucaneiro/nobre adicionaria 'cha' a defenseAttrs — e o
  // dedup garante que o mesmo atributo não conte duas vezes.
  const defenseAttrs: AttrKey[] = ["dex"];
  const dexPart = dexNaDefesa(sumUniqueAttrMods(defenseAttrs, modifiers), armor);
  const defense =
    10 + dexPart + armorDefBonus + effectiveDefenseBonus;
  // A Defesa "outros" era um número só na ficha — o jogador via "+5" e não
  // sabia de onde. Agora cada parcela vem com a sua fonte; é a explicabilidade
  // que o modelo de modifiers comprou, e o primeiro lugar a gastá-la.
  const defenseParts = breakdown(mods, T.defense).map((p) => ({
    value: p.value,
    label: nomeDaFonte(p.source, abilityDefs),
    ...(p.bonusType ? { bonusType: p.bonusType } : {}),
  }));

  const defenseBreakdown = {
    base: 10,
    dex: dexPart,
    armor: armor?.defenseBonus ?? 0,
    shield: shield?.defenseBonus ?? 0,
    other: effectiveDefenseBonus, // inclui condicionais ativos (Parte B)
  };

  // ── (Parte E) Progressão de magias: conhecidas por nível ──
  // (o círculo máximo já foi calculado lá em cima — ver computedMaxCircle)
  const spellsKnown = input.spellProgression
    ? classSpellsKnown(input.spellProgression, input.level)
    : null;

  // CD de habilidades: 10 + floor(nível/2) + mod(atributo).
  const cd = (attr: AttrKey) => 10 + Math.floor(input.level / 2) + modifiers[attr];

  const castingKeyAttr = resolveCastingKey(
    total,
    input.spellProgression?.atributoChave,
    input.classSpellTradition
  );
  const castingCd = { arcana: cd(castingKeyAttr.arcana), divina: cd(castingKeyAttr.divina) };

  return {
    baseAttributes,
    finalAttributes,
    modifiers,
    maxLoad,
    maxLoadCeiling,
    currentLoad,
    overloaded,
    maxPv,
    maxPm,
    maxCircle: computedMaxCircle,
    spellsKnown,
    skillModifiers,
    trainedSkills: input.trainedSkills,
    defense,
    defenseParts,
    defenseBreakdown,
    armorPenalty,
    armorProficient,
    attackPenalty,
    overloadPenalty,
    size,
    sizeModifier: sizeData,
    displacement,
    cd,
    castingKeyAttr,
    castingCd,
    spellCastingAttr: total.spellCastingAttr,
    divineKeyAttr: castingKeyAttr.divina,
    divineCd: castingCd.divina,
    hasDivineSpellcasting: total.hasDivineSpellcasting,
    resistances: effectiveResistances,
    situationalBonuses,
    // O agregado que sai daqui é o das DUAS fases (base + condicionais ativos),
    // porque é isso que a ficha mostra. Antes o condicional era enxertado no
    // `resolved` campo a campo, à mão, logo acima — e quem adicionasse um campo
    // novo precisava lembrar de enxertá-lo também.
    resolved: total,
    pendingChoices: dedupePendingChoices(total.pendingChoices),
    tormentaCharismaPenalty,
    categoryCounts,
  };
}

// ─── Coleta de grants de TODAS as fontes ──────────────────────
/**
 * De onde um punhado de grants veio. O rótulo é o que o jogador lê num tooltip
 * ("+2 de Armadura de Couro"), e `kind` é como a ficha agrupa ou escolhe ícone.
 */
export interface FonteDeGrants {
  label: string;
  kind: "race" | "class" | "origin" | "item" | "devotion" | "extra";
  grants: Grant[];
}

/**
 * As fontes do personagem, cada uma com nome.
 *
 * `collectGrants` devolvia uma lista achatada, e com isso a origem de cada
 * efeito se perdia na hora da coleta — o motor carimbava `source` só quando
 * expandia uma habilidade, então metade dos modificadores de uma ficha real
 * ficava anônima e o `breakdown` não conseguia explicar a Defesa.
 *
 * Aqui a origem é preservada. Resolver por fonte e fundir dá o MESMO resultado
 * que resolver tudo junto — é a lei do homomorfismo (grants.homomorphism.test),
 * e é ela que torna isto uma mudança de rótulo, não de semântica.
 */
export function collectGrantSources(args: {
  race?: Race;
  primaryClass?: Class;
  primaryClassLevel?: number;
  originId?: string | null;
  equippedItems?: Item[];
  equippedCreationItems?: CreationItemDef[];
  // Devoção é uma fonte como as outras: entra na mesma fila de grants.
  devotion?: DevotionState | null;
  hasHolySymbol?: boolean;
  // Concedidos pelo mestre, fora dos limites da ficha (ver extrasGrants).
  extraPowers?: string[];
  extraSpells?: string[];
}): FonteDeGrants[] {
  const fontes: FonteDeGrants[] = [];
  const põe = (label: string, kind: FonteDeGrants["kind"], grants: Grant[]) => {
    if (grants.length) fontes.push({ label, kind, grants });
  };

  if (args.race) {
    // PoC: Anão usa o contrato rico migrado; demais caem no adaptador genérico.
    põe(args.race.name, "race", resolveRaceGrants(args.race));
  }
  if (args.primaryClass) {
    põe(args.primaryClass.name, "class", classGrants(args.primaryClass, args.primaryClassLevel));
  }
  if (args.originId) {
    const origin = ORIGIN_BY_ID[args.originId];
    if (origin) põe(origin.name, "origin", originGrants(origin));
  }
  for (const it of args.equippedItems ?? []) põe(it.name, "item", itemGrants(it));
  for (const def of args.equippedCreationItems ?? []) põe(def.name, "item", creationItemGrants(def));

  // Devoção: poderes concedidos só valem com símbolo sagrado (a regra de
  // gating vive em devotionGrants); +2 PM/patamar do "Bem" independe dele.
  if (args.devotion) {
    põe(
      // O nome da divindade vem do catálogo; sem ele o rótulo genérico ainda
      // é melhor que nenhum — o jogador ao menos sabe que o efeito é da devoção.
      getDivindade(args.devotion.godId)?.nome ?? "Devoção",
      "devotion",
      devotionGrants(args.devotion, { hasHolySymbol: args.hasHolySymbol ?? false })
    );
  }

  põe(
    "Extra (mestre)",
    "extra",
    extrasGrants({ powers: args.extraPowers, spells: args.extraSpells })
  );

  return fontes;
}

/** A lista achatada, para quem não se importa com a origem. */
export function collectGrants(args: Parameters<typeof collectGrantSources>[0]): Grant[] {
  return collectGrantSources(args).flatMap((f) => f.grants);
}

// ─── Derivação completa a partir das fatias ───────────────────
// O corpo que era do useMemo de useDerivedCharacter, sem React: é o que
// permite derivar uma ficha SALVA fora do navegador (a rota que rola a
// iniciativa do jogador precisa do modificador de Iniciativa no servidor, e
// duplicar a regra de perícia seria a maneira certa de as duas divergirem).
export type FatiasDaFicha = {
  character: Character | null;
  origin: string | null;
  creationInventory: CreationItem[];
  equippedItems: Partial<Record<EquipSlot, CreationItem>>;
  resolvedChoices: Record<string, Grant[]>;
  devotion: DevotionState | null;
  activeToggles: string[];
  tibares: number;
  allTrained: string[];
  // Concedidos pelo mestre fora dos limites (ver extrasGrants). Ausentes em
  // ficha antiga/chamador que não tem a fatia → sem extras.
  extraPowers?: string[];
  extraSpells?: string[];
  // Cópias dos poderes da Forja que a ficha guarda (ver types/forja.ts).
  // Entram no catálogo de poderes desta derivação — ver catalogoDePoderes.
  poderesDaForja?: PoderesDaForja;
};

// ─── Catálogo de poderes da ficha ─────────────────────────────
//
// O livro mais as cópias da Forja que a ficha guarda. A identidade do array
// devolvido importa: `abilityDefsFor` guarda o mapa de habilidades por
// catálogo, e remontá-lo custava 15,7 ms por derivação. Um array novo a cada
// render desfaria o cache — por isso a união é guardada pela identidade do
// objeto de cópias, que a store (immer) só troca quando ele muda de fato.
// Ficha sem Forja usa ALL_POWERS, o mesmo objeto de sempre.
const catalogosComForja = new WeakMap<PoderesDaForja, Power[]>();

export function catalogoDePoderes(poderesDaForja: PoderesDaForja | undefined): Power[] {
  if (!poderesDaForja) return ALL_POWERS;
  const emCache = catalogosComForja.get(poderesDaForja);
  if (emCache) return emCache;
  const daForja = Object.values(poderesDaForja).map((p) => p.def);
  const catalogo = daForja.length ? [...ALL_POWERS, ...daForja] : ALL_POWERS;
  catalogosComForja.set(poderesDaForja, catalogo);
  return catalogo;
}

export function derivarDeFatias(f: FatiasDaFicha): DerivedCharacter | null {
  const {
    character,
    origin,
    creationInventory,
    equippedItems,
    resolvedChoices,
    devotion,
    activeToggles,
    tibares,
    allTrained,
    extraPowers,
    extraSpells,
    poderesDaForja,
  } = f;
  if (!character) return null;
  const primaryClass = character.classes[0]?.class;
  const equippedDomain = character.inventory
    .filter((i) => i.isEquipped)
    .map((i) => i.item);

  // Símbolo sagrado: procura no inventário de criação (mochila + origem).
  const holySymbol = inventoryHasHolySymbol(creationInventory);

  const fontes = collectGrantSources({
    race: character.race,
    primaryClass,
    primaryClassLevel: character.classes[0]?.classLevel,
    originId: origin,
    equippedItems: equippedDomain,
    equippedCreationItems: Object.values(equippedItems).filter(Boolean) as CreationItemDef[],
    devotion,
    hasHolySymbol: holySymbol,
    extraPowers,
    extraSpells,
  });

  const toPiece = (it: CreationItem | undefined) =>
    it
      ? {
          defenseBonus: it.defenseBonus ?? 0,
          armorPenalty: it.armorPenalty ?? 0,
          armorCategory: it.armorCategory,
        }
      : null;
  const equippedArmor = toPiece(equippedItems.body);
  // Sem slot de escudo próprio: o escudo, quando equipado, mora na mão
  // secundária junto de armas leves/focos (só um item por vez ali).
  const equippedShield =
    equippedItems.offHand?.category === "shield" ? toPiece(equippedItems.offHand) : null;

  return deriveCharacter({
    baseScores: {
      str: character.baseStr, dex: character.baseDex, con: character.baseCon,
      int: character.baseInt, wis: character.baseWis, cha: character.baseCha,
    },
    level: character.level,
    pvClasses: character.classes.map((c) => {
      const def = getClassDef(c.class.name);
      return {
        pvBase: def?.pvBase ?? c.class.initialHp,
        pvPerLevel: def?.pvPerLevel ?? 0,
        level: c.classLevel,
      };
    }),
    pmClasses: character.classes.map((c) => ({
      pmPerLevel: c.class.manaPerLevel || c.class.initialMana,
      level: c.classLevel,
    })),
    pmAttr: primaryClass?.primaryAttribute ?? "int",
    // Fontes com nome: é o que faz a ficha conseguir dizer "+2 de Armadura de
    // Couro" em vez de "+2 (?)".
    grants: [],
    grantSources: fontes,
    resolvedChoices,
    trainedSkills: new Set(allTrained),
    inventory: creationInventory,
    // Dinheiro carregado entra na carga: 1.000 T$ = 1 espaço (tibares.ts).
    tibares,
    hasMochila: creationInventory.some((i) =>
      i.name === "Mochila de Aventureiro"
    ),
    equippedArmor,
    equippedShield,
    size: sizeOfRace(character.race.name),
    // Parte E: progressão de magias do catálogo da classe (se houver).
    spellProgression: primaryClass ? getClassDef(primaryClass.name)?.magias : undefined,
    classSpellTradition: primaryClass
      ? CLASS_SPELL_TRADITIONS[classSlug(primaryClass.name)]?.[0]
      : undefined,
    powerCatalog: catalogoDePoderes(poderesDaForja),
    deityWeapons: deityWeapons(devotion?.godId, DIVINDADE_BY_ID, CREATION_ITEMS),
    activeToggles,
  });
}
