// ============================================================
// HABILIDADES ATIVAS LIGÁVEIS (fonte única para a UI de toggles)
// ============================================================
//
// Uma habilidade ativa pode vir de DOIS catálogos: ABILITY_DEFS (raça, classe,
// devoção) e o catálogo de PODERES (`Power.activation === "active"`). O drawer
// de rolagem só olhava o primeiro — então poderes ativos como Mira Apurada,
// En Garde e Vindicação não tinham como ser ligados em lugar nenhum e seus
// grants nunca chegavam à ficha. Este módulo unifica a busca.

import { ABILITY_DEFS } from "../data/abilities";
import { POWER_BY_ID } from "../data/powers";
import type { Grant } from "../../types/grants";

export interface ActiveDef {
  name: string;
  description: string;
  grants: Grant[];
  pmCost?: number;
}

// Definição ativa do id, venha de onde vier. null = não existe ou é passiva
// (passiva não precisa de toggle: os grants já valem sempre).
export function activeDefOf(id: string): ActiveDef | null {
  const ability = ABILITY_DEFS[id];
  if (ability?.type === "active") {
    return {
      name: ability.name,
      description: ability.description,
      grants: ability.grants ?? [],
      pmCost: ability.pmCost,
    };
  }
  const power = POWER_BY_ID[id];
  if (power?.activation === "active") {
    return {
      name: power.name,
      description: power.description,
      grants: power.grants,
      pmCost: power.pmCost,
    };
  }
  return null;
}

// Habilidades ativas do personagem cujos grants tocam alguma das famílias
// pedidas (ataque/dano/crítico no drawer de combate, perícia na aba de
// perícias, cura no picker de cura).
// A família do grant pode estar ANINHADA: uma ativa cujo efeito é
// `conditional` (Camuflagem Mimética: +10 em Furtividade sem armadura) tem
// `conditional` no topo e o skillBonus lá dentro. Olhar só o topo escondia o
// toggle e o poder ficava inligável.
function tocaAlgumaFamilia(grants: Grant[], grantTypes: Set<string>): boolean {
  return grants.some((g) => {
    if (grantTypes.has(g.type)) return true;
    if (g.type === "conditional" || g.type === "grantBundle") {
      return tocaAlgumaFamilia(g.grants, grantTypes);
    }
    if (g.type === "choice") return tocaAlgumaFamilia(g.options, grantTypes);
    return false;
  });
}

export function activeTogglesFor(
  abilityIds: Iterable<string>,
  grantTypes: Set<string>
): { id: string; def: ActiveDef }[] {
  const out: { id: string; def: ActiveDef }[] = [];
  for (const id of abilityIds) {
    const def = activeDefOf(id);
    if (def && tocaAlgumaFamilia(def.grants, grantTypes)) out.push({ id, def });
  }
  return out;
}

// ─── Famílias de grant por painel de toggle ───────────────────
// Vivem AQUI, e não no componente, porque o teste de alcançabilidade ("todo
// poder ativo é ligável em algum lugar") precisa olhar exatamente o mesmo
// conjunto que a UI usa — quando os dois ficavam separados, o teste passava
// com uma família que a tela não expunha e o poder continuava inligável.
export const COMBAT_TOGGLE_GRANTS = new Set([
  "attackBonus", "damageBonus", "damageDice", "damageStep", "critModifier",
  // Ativa DEFENSIVA (Barreira Mística: 1 PM por +4 na Defesa até o próximo
  // turno) também só tem valor dentro do combate.
  "defense", "resistance",
]);
export const SKILL_TOGGLE_GRANTS = new Set(["skillBonus", "attribute", "attributeChoice"]);
export const HEAL_TOGGLE_GRANTS = new Set(["healing"]);

// União do que a UI realmente expõe. Um poder ativo fora dela não tem toggle.
export const ALL_TOGGLE_GRANTS = new Set([
  ...COMBAT_TOGGLE_GRANTS, ...SKILL_TOGGLE_GRANTS, ...HEAL_TOGGLE_GRANTS,
]);
