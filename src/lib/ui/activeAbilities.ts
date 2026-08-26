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
    return { name: power.name, description: power.description, grants: power.grants };
  }
  return null;
}

// Habilidades ativas do personagem cujos grants tocam alguma das famílias
// pedidas (ataque/dano/crítico no drawer de combate, perícia na aba de
// perícias, cura no picker de cura).
export function activeTogglesFor(
  abilityIds: Iterable<string>,
  grantTypes: Set<string>
): { id: string; def: ActiveDef }[] {
  const out: { id: string; def: ActiveDef }[] = [];
  for (const id of abilityIds) {
    const def = activeDefOf(id);
    if (def && def.grants.some((g) => grantTypes.has(g.type))) out.push({ id, def });
  }
  return out;
}
