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
}

function checkPrerequisite(req: Prerequisite, ctx: ValidatorContext): boolean {
  switch (req.type) {
    case "attribute":
      return (ctx.finalAttributes[req.attr] ?? 0) >= req.min;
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
