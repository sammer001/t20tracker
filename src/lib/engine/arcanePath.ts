// ============================================================
// CAMINHO DO ARCANISTA — caminho, foco e linhagem viram grants
// ============================================================
// Módulo próprio (e não character.ts) porque a STORE precisa chamar isto ao
// selar a escolha, e character.ts importa a store de volta para o hook
// useDerivedCharacter — importar de lá fecharia o ciclo.

import type { Grant } from "../../types/grants";
import type { ArcanePath } from "../constants/classAbilities";

// Atributo-chave por caminho (livro): Bruxo e Mago usam Inteligência,
// Feiticeiro usa Carisma.
export function arcanePathGrants(
  path: ArcanePath,
  focus?: string,
  linhagem?: { lineage?: string; dragonType?: string }
): Grant[] {
  const grants: Grant[] = [];
  if (path === "mago") {
    grants.push(
      { type: "item", itemId: "arcana-grimorio" },
      { type: "spell", bonusKnown: 1 },
      { type: "castingAttrOverride", scope: "arcana", attr: "int" },
    );
  } else if (path === "bruxo") {
    if (focus) grants.push({ type: "item", itemId: `arcana-foco:${focus}` });
    grants.push({ type: "castingAttrOverride", scope: "arcana", attr: "int" });
  } else if (path === "feiticeiro") {
    grants.push({ type: "castingAttrOverride", scope: "arcana", attr: "cha" });
    grants.push(...heranca(linhagem?.lineage, linhagem?.dragonType));
  }
  return grants;
}

/**
 * Herança BÁSICA da linhagem — o que vale já no 1º nível. As heranças
 * aprimorada e superior chegam pelos poderes de mesmo nome (6º e 11º), que
 * são outra entrada do catálogo.
 */
function heranca(lineage: string | undefined, dragonType?: string): Grant[] {
  switch (lineage) {
    case "Dracônica":
      return [
        { type: "pv", value: { attr: "cha" } },
        // Sem o tipo escolhido não há RD que faça sentido — o PV vale de todo
        // jeito, então a herança não fica esperando a sub-escolha inteira.
        ...(dragonType
          ? [{ type: "resistance" as const, damageType: dragonType.toLowerCase(), value: 5 }]
          : []),
      ];
    case "Feérica":
      return [
        { type: "skill", skill: "Enganação" },
        {
          type: "choice",
          choiceId: "linhagem-feerica:magia",
          pick: 1,
          label: "Magia de Encantamento ou Ilusão (1º círculo)",
          options: [],
          query: { entity: "spell", circle: 1, school: ["Encantamento", "Ilusão"] },
        },
      ];
    case "Rubra":
      return [
        {
          type: "choice",
          choiceId: "linhagem-rubra:poder",
          pick: 1,
          label: "Um poder da Tormenta",
          options: [],
          query: { entity: "power", category: ["tormenta"] },
        },
      ];
    default:
      return [];
  }
}

