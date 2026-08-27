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

function checkPrerequisite(req: Prerequisite, ctx: ValidatorContext): boolean {
  switch (req.type) {
    case "attribute": {
      const v = ctx.finalAttributes[req.attr] ?? 0;
      return v >= req.min && (req.max === undefined || v <= req.max);
    }
    case "skill":
      return ctx.trainedSkills.includes(req.skillId);
    case "power":
      return ctx.acquiredPowerIds.includes(req.powerId);
    case "level":
      return ctx.level >= req.min;
    case "proficiency":
      return ctx.proficiencies.includes(req.proficiencyId);
    case "powerAnyOf":
      return req.powerIds.some((id) => ctx.acquiredPowerIds.includes(id));
    case "skillAnyOf":
      return req.skillIds.some((id) => ctx.trainedSkills.includes(id));
    case "spellcasting":
      return ctx.hasSpellcasting === true;
    case "devotion":
      if (!ctx.deity) return false;
      return !req.deities || req.deities.length === 0 || req.deities.includes(ctx.deity);
    case "categoryCount":
      return (
        ctx.acquiredPowerIds.filter((id) => POWER_BY_ID[id]?.category === req.category).length >=
        req.min
      );
    case "spellCircle":
      return (ctx.maxCircle ?? 0) >= req.min;
    case "race":
      return req.races.some((r) => raceMatches(ctx.raceSlug, r));
    case "spellKnown":
      return ctx.knownSpells?.includes(req.spellId) ?? false;
    default: {
      // Exaustividade: se uma nova variante de Prerequisite for adicionada
      // sem tratamento acima, o TypeScript acusa neste ponto (mesmo padrão
      // de grants.ts). Falha fechada — poder some elegível vira inelegível.
      const _exhaustive: never = req;
      void _exhaustive;
      return false;
    }
  }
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

export function describePrerequisite(req: Prerequisite): string {
  switch (req.type) {
    case "attribute":
      return req.max !== undefined
        ? `${ATTRIBUTE_LABELS[req.attr]} ${req.max} ou menor`
        : `${ATTRIBUTE_LABELS[req.attr]} ${req.min}+`;
    case "skill":
      return `treinado em ${req.skillId}`;
    case "skillAnyOf":
      return `treinado em ${listar(req.skillIds, "ou")}`;
    case "power":
      return `poder ${nomeDoPoder(req.powerId)}`;
    case "powerAnyOf":
      return `poder ${listar(req.powerIds.map(nomeDoPoder), "ou")}`;
    case "level":
      return `${req.min}º nível`;
    case "proficiency":
      return `proficiência em ${PROFICIENCY_BY_ID[req.proficiencyId]?.name ?? req.proficiencyId}`;
    case "spellcasting":
      return "saber lançar magias";
    case "devotion": {
      if (!req.deities || req.deities.length === 0) return "ser devoto de uma divindade";
      const nomes = req.deities.map((id) => DIVINDADE_BY_ID[id]?.nome ?? id);
      return `devoto de ${listar(nomes, "ou")}`;
    }
    case "categoryCount":
      return `${req.min} outro${req.min > 1 ? "s" : ""} poder${req.min > 1 ? "es" : ""} ${
        CATEGORIA_LABEL[req.category] ?? req.category
      }`;
    case "spellCircle":
      return `lançar magias de ${ORDINAL[req.min] ?? `${req.min}º`} círculo`;
    case "race":
      return `raça ${listar(req.races.map(nomeDaRaca), "ou")}`;
    case "spellKnown":
      return `magia ${SPELLS.find((sp) => sp.id === req.spellId)?.name ?? req.spellId}`;
    default: {
      const _exhaustive: never = req;
      void _exhaustive;
      return "";
    }
  }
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
