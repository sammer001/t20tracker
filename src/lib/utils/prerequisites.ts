// ============================================================
// VALIDADOR DE PRÉ-REQUISITOS DE PODERES
// ============================================================
//
// Função pura — não acessa a store diretamente. O chamador
// monta o ValidatorContext com os valores já derivados pelo
// pipeline de grants (atributos finais, perícias, proficiências).

import type { AttrKey } from "../../types/grants";
import type { Prerequisite } from "../../types/powers";
import { GENERAL_POWER_BY_ID } from "../data/powers/general";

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
  const power = GENERAL_POWER_BY_ID[powerId];
  if (!power) return false;
  return power.prerequisites.every((req) => checkPrerequisite(req, ctx));
}
