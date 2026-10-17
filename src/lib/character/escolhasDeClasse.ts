// ============================================================
// ESCOLHAS DE HABILIDADE DE CLASSE — quando estão completas
// ============================================================
// Uma fonte só para "esta sub-escolha já pode ser selada?". Antes o critério
// vivia dentro de cada componente (caminho do Arcanista, escolas do Bardo e
// do Druida, perícias do Especialista), e o passo de Classe só sabia contar
// as que o jogador tinha selado à mão — daí os dois cliques: "Confirmar
// escolha" no card, depois "Confirmar Classe".

import { getClassAbilities, type Ability, type AbilityChoiceData, type ArcanePathChoiceData } from "../constants/classAbilities";
import type { Grant } from "../../types/grants";
import type { SpellSchool } from "../constants/spells";

function comoCaminho(data: AbilityChoiceData | undefined): ArcanePathChoiceData | null {
  return data && typeof data === "object" && !Array.isArray(data) ? data : null;
}

function comoLista(data: AbilityChoiceData | undefined): string[] {
  return Array.isArray(data) ? data : [];
}

/** A sub-escolha tem tudo o que a regra exige pra ser selada. */
export function escolhaCompleta(ability: Ability, data: AbilityChoiceData | undefined): boolean {
  switch (ability.choiceType) {
    case "arcane-path": {
      const c = comoCaminho(data);
      if (!c) return false;
      return c.path === "mago" || (c.path === "bruxo" && !!c.focus) || (c.path === "feiticeiro" && !!c.lineage);
    }
    case "spell-schools":
      return comoLista(data).length === (ability.schoolPick ?? 3);
    case "skills":
      return comoLista(data).length === (ability.maxSkillChoices ?? 2);
    default:
      return data !== undefined;
  }
}

/** Grants que as escolas escolhidas concedem (acesso às magias daquelas escolas). */
export function grantsDasEscolas(ability: Ability, data: AbilityChoiceData | undefined): Grant[] {
  return comoLista(data).map(
    (school): Grant => ({
      type: "spellAccess",
      traditions: ability.spellTraditions ?? ["arcana"],
      schools: [school as SpellSchool],
    })
  );
}

/**
 * Escolhas que dependem de perícias já treinadas (o Especialista do Ladino).
 * No passo de Classe ainda não há nenhuma — o passo de Perícias vem depois —,
 * então elas não podem travar o assistente: ficam pra aba Poderes da ficha.
 */
export function dependeDePericiasTreinadas(ability: Ability): boolean {
  return ability.choiceType === "skills";
}

/** Escolhas da classe que ainda impedem seguir: não seladas E incompletas. */
export function escolhasQueFaltam(
  classNameValue: string | undefined,
  choices: Record<string, { isFinalized: boolean; data?: AbilityChoiceData }>
): number {
  return getClassAbilities(classNameValue).filter((a) => {
    if (!a.hasChoices || dependeDePericiasTreinadas(a)) return false;
    const entry = choices[a.id];
    return !entry?.isFinalized && !escolhaCompleta(a, entry?.data);
  }).length;
}
