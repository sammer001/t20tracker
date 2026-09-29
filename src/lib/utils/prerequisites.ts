// ============================================================
// VALIDADOR DE PRÉ-REQUISITOS DE PODERES
// ============================================================
//
// Função pura — não acessa a store diretamente. O chamador
// monta o ValidatorContext com os valores já derivados pelo
// pipeline de grants (atributos finais, perícias, proficiências).

import type { AttrKey } from "../../types/grants";
import type { Prerequisite } from "../../types/powers";
import { POWER_BY_ID } from "../data/powers";
import { ATTRIBUTE_LABELS } from "../../types/index";
import { PROFICIENCY_BY_ID } from "../constants/proficiencies";
import { DIVINDADE_BY_ID } from "../data/divindades";
import { ABILITY_DEFS } from "../data/abilities";
import { SPELLS } from "../constants/spells";
import { CLASS_ABILITIES } from "../constants/classAbilities";

export interface ValidatorContext {
  level: number;
  // Atributos pós-grants (base + Σ grants 'attribute') — usar os valores
  // calculados pelo pipeline em lib/engine/character.ts, não os valores base.
  finalAttributes: Record<AttrKey, number>;
  // Perícias treinadas — usar selectAllTrainedSkills() da character-store.
  trainedSkills: string[];
  // IDs dos poderes já adquiridos pelo personagem.
  acquiredPowerIds: string[];
  // Proficiências resolvidas (de ResolvedGrants.proficiencies).
  proficiencies: string[];
  // Habilidade de classe "Magias" (arcana ou divina) — pré-requisito comum
  // dos Poderes de Magia. Ausente/false = não lança magias.
  hasSpellcasting?: boolean;
  // Deus do qual o personagem é devoto (Devoção). Ausente = não é devoto.
  deity?: string;
  // Círculo máximo de magia acessível (DerivedCharacter.maxCircle).
  maxCircle?: number;
  // Magias que o personagem conhece (as da classe + as concedidas por grant).
  knownSpells?: string[];
  // Slug da raça do personagem (classSlug do nome — ver RACE_GRANTS).
  // Ausente = raça desconhecida: nenhum poder de raça é elegível.
  raceSlug?: string;
}

// "suraggel" casa com "suraggel aggelus"; "aggelus" sozinho não casa nada.
function raceMatches(slug: string | undefined, alvo: string): boolean {
  if (!slug) return false;
  return slug === alvo || slug.startsWith(`${alvo} `);
}


/**
 * Retorna `true` se o personagem descrito por `ctx` satisfaz todos os
 * pré-requisitos do poder identificado por `powerId`.
 *
 * Retorna `false` se o poder não existir no catálogo.
 */
export function validatePrerequisites(
  powerId: string,
  ctx: ValidatorContext
): boolean {
  const power = POWER_BY_ID[powerId];
  if (!power) return false;
  return power.prerequisites.every((req) => checkPrerequisite(req, ctx));
}


// ─── Texto legível de um pré-requisito ────────────────────────
// A ficha dizia só "pré-requisitos não cumpridos", sem contar QUAIS — o
// jogador tinha que abrir o livro para descobrir por que o card estava
// travado. Estas funções são a fonte única desse texto.

// Um pré-requisito de "poder" pode apontar para um Power do catálogo OU para
// uma habilidade de classe/raça (Fúria, Caminho do Arcanista) — as duas moram
// em catálogos diferentes e o card não pode mostrar um id cru.
function nomeDoPoder(id: string): string {
  const direto = POWER_BY_ID[id]?.name ?? ABILITY_DEFS[id]?.name;
  if (direto) return direto;
  // Opção de uma escolha de habilidade de classe ("arcanista-caminho:mago"):
  // o id é sintético (habilidade + valor escolhido) e só o rótulo da opção
  // tem nome humano.
  const opcao = OPCOES_DE_HABILIDADE[id];
  return opcao ?? id;
}

// "<abilityId>:<valor>" → "Mago (Caminho do Arcanista)".
const OPCOES_DE_HABILIDADE: Record<string, string> = Object.fromEntries(
  Object.values(CLASS_ABILITIES).flatMap((abilities) =>
    abilities.flatMap((a) =>
      (a.choiceOptions ?? []).map((opt) => [`${a.id}:${opt.value}`, `${opt.label} (${a.name})`])
    )
  )
);

// Slugs cujo nome tem acento — o slug é normalizado (classSlug remove acento),
// então capitalizar de volta não basta: "anao" viraria "Anao".
const NOME_DA_RACA: Record<string, string> = {
  anao: "Anão",
  satiro: "Sátiro",
  silfide: "Sílfide",
  "sereia/tritao": "Sereia/Tritão",
};

// Slug de raça → nome apresentável ("meio-elfo" → "Meio-Elfo").
function nomeDaRaca(slug: string): string {
  const comAcento = NOME_DA_RACA[slug];
  if (comAcento) return comAcento;
  return slug
    .split(" ")
    .map((parte) =>
      parte
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join("-")
    )
    .join(" ");
}

function listar(itens: string[], conector: "e" | "ou"): string {
  if (itens.length <= 1) return itens[0] ?? "";
  return `${itens.slice(0, -1).join(", ")} ${conector} ${itens[itens.length - 1]}`;
}

const ORDINAL = ["", "1º", "2º", "3º", "4º", "5º"];

const CATEGORIA_LABEL: Record<string, string> = {
  combat: "de Combate",
  destiny: "de Destino",
  magic: "de Magia",
  tormenta: "da Tormenta",
  granted: "concedidos",
  class: "de classe",
  race: "de raça",
  group: "de grupo",
};

// ============================================================
// REGISTRO DE PRÉ-REQUISITOS — avaliar e descrever, lado a lado
// ============================================================
// Isto eram DOIS `switch` sobre o mesmo discriminante, a ~130 linhas de
// distância: um avaliava (`checkPrerequisite`), outro descrevia
// (`describePrerequisite`). Adicionar uma variante de Prerequisite exigia
// lembrar dos dois — shotgun surgery —, e o `never` no default só acusava
// DEPOIS de alguém escrever o `case`: a variante esquecida por inteiro passava
// batida em silêncio.
//
// O repositório já resolveu isso melhor, em engine/handlers/types.ts:
//
//   "O tipo mapeado é a exaustividade: uma variante nova de Grant sem entrada
//    aqui não compila. É mais forte que o `never` do switch, que só reclamava
//    depois de alguém escrever um `case` — a chave ausente era invisível."
//
// Mesma solução, mesmo problema. `RegistroDePrerequisitos` é um tipo mapeado
// sobre `Prerequisite["type"]`: faltar uma entrada é erro de compilação, e as
// duas metades de cada regra passam a viver a três linhas uma da outra.

interface RegraDePrerequisito<T extends Prerequisite["type"]> {
  /** O personagem descrito por `ctx` cumpre este pré-requisito? */
  cumpre(req: Extract<Prerequisite, { type: T }>, ctx: ValidatorContext): boolean;
  /** Texto para a ficha ("treinado em Luta"), sem o id cru. */
  descreve(req: Extract<Prerequisite, { type: T }>): string;
}

type RegistroDePrerequisitos = {
  [T in Prerequisite["type"]]: RegraDePrerequisito<T>;
};

const REGRAS: RegistroDePrerequisitos = {
  attribute: {
    cumpre: (r, ctx) => {
      const v = ctx.finalAttributes[r.attr] ?? 0;
      return v >= r.min && (r.max === undefined || v <= r.max);
    },
    descreve: (r) =>
      r.max !== undefined
        ? `${ATTRIBUTE_LABELS[r.attr]} ${r.max} ou menor`
        : `${ATTRIBUTE_LABELS[r.attr]} ${r.min}+`,
  },
  skill: {
    cumpre: (r, ctx) => ctx.trainedSkills.includes(r.skillId),
    descreve: (r) => `treinado em ${r.skillId}`,
  },
  skillAnyOf: {
    cumpre: (r, ctx) => r.skillIds.some((id) => ctx.trainedSkills.includes(id)),
    descreve: (r) => `treinado em ${listar(r.skillIds, "ou")}`,
  },
  power: {
    cumpre: (r, ctx) => ctx.acquiredPowerIds.includes(r.powerId),
    descreve: (r) => `poder ${nomeDoPoder(r.powerId)}`,
  },
  powerAnyOf: {
    cumpre: (r, ctx) => r.powerIds.some((id) => ctx.acquiredPowerIds.includes(id)),
    descreve: (r) => `poder ${listar(r.powerIds.map(nomeDoPoder), "ou")}`,
  },
  level: {
    cumpre: (r, ctx) => ctx.level >= r.min,
    descreve: (r) => `${r.min}º nível`,
  },
  proficiency: {
    cumpre: (r, ctx) => ctx.proficiencies.includes(r.proficiencyId),
    descreve: (r) =>
      `proficiência em ${PROFICIENCY_BY_ID[r.proficiencyId]?.name ?? r.proficiencyId}`,
  },
  spellcasting: {
    cumpre: (_r, ctx) => ctx.hasSpellcasting === true,
    descreve: () => "saber lançar magias",
  },
  devotion: {
    cumpre: (r, ctx) => {
      if (!ctx.deity) return false;
      return !r.deities || r.deities.length === 0 || r.deities.includes(ctx.deity);
    },
    descreve: (r) => {
      if (!r.deities || r.deities.length === 0) return "ser devoto de uma divindade";
      return `devoto de ${listar(r.deities.map((id) => DIVINDADE_BY_ID[id]?.nome ?? id), "ou")}`;
    },
  },
  categoryCount: {
    cumpre: (r, ctx) =>
      ctx.acquiredPowerIds.filter((id) => POWER_BY_ID[id]?.category === r.category).length >=
      r.min,
    descreve: (r) =>
      `${r.min} outro${r.min > 1 ? "s" : ""} poder${r.min > 1 ? "es" : ""} ${
        CATEGORIA_LABEL[r.category] ?? r.category
      }`,
  },
  spellCircle: {
    cumpre: (r, ctx) => (ctx.maxCircle ?? 0) >= r.min,
    descreve: (r) => `lançar magias de ${ORDINAL[r.min] ?? `${r.min}º`} círculo`,
  },
  race: {
    cumpre: (r, ctx) => r.races.some((x) => raceMatches(ctx.raceSlug, x)),
    descreve: (r) => `raça ${listar(r.races.map(nomeDaRaca), "ou")}`,
  },
  spellKnown: {
    cumpre: (r, ctx) => ctx.knownSpells?.includes(r.spellId) ?? false,
    descreve: (r) => `magia ${SPELLS.find((sp) => sp.id === r.spellId)?.name ?? r.spellId}`,
  },
};

// O `as never` estreita o argumento para a variante daquela chave. É seguro
// porque a chave vem do PRÓPRIO req: REGRAS[req.type] é, por construção, a
// regra que trata `req`. O TypeScript não consegue correlacionar as duas
// coisas sozinho (é o limite conhecido de união discriminada + tipo mapeado).
function regraDe(req: Prerequisite) {
  return REGRAS[req.type] as RegraDePrerequisito<Prerequisite["type"]>;
}

function checkPrerequisite(req: Prerequisite, ctx: ValidatorContext): boolean {
  return regraDe(req).cumpre(req as never, ctx);
}

export function describePrerequisite(req: Prerequisite): string {
  return regraDe(req).descreve(req as never);
}

// Todos os pré-requisitos do poder, em texto. Lista vazia = poder sem
// pré-requisito (a maioria dos poderes de classe).
export function describePrerequisites(powerId: string): string[] {
  return (POWER_BY_ID[powerId]?.prerequisites ?? []).map(describePrerequisite);
}

// Só os que o personagem AINDA não cumpre — é o que a ficha destaca no card
// travado ("Falta: Força 2, treinado em Luta").
export function unmetPrerequisites(powerId: string, ctx: ValidatorContext): string[] {
  const power = POWER_BY_ID[powerId];
  if (!power) return [];
  return power.prerequisites
    .filter((req) => !checkPrerequisite(req, ctx))
    .map(describePrerequisite);
}
