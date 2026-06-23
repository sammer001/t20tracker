// ============================================================
// OSTEON — esqueleto reanimado (attributeChoice com exclusão)
// ============================================================
//
// "+2 em três atributos diferentes, exceto Constituição." É o caso-teste
// canônico do attributeChoice com `exclude`: o resolvedor remove CON das
// opções e desugar para um 'choice' de pick 3 sobre os 5 atributos restantes.

import type { RaceDef } from "./types";

export const OSTEON: RaceDef = {
  id: "osteon",
  name: "Osteon",
  description:
    "Mortos-vivos conscientes — esqueletos que retornaram com a mente intacta. Imunes às fraquezas da carne, mas marcados pela morte que carregam.",
  creatureType: "Morto-Vivo",
  size: "Médio",
  grants: [
    // +2 em três atributos distintos, exceto Constituição.
    {
      type: "attributeChoice",
      choiceId: "race:osteon:boost",
      value: 1,
      count: 3,
      exclude: ["con"],
    },
    // Morto-vivo: imune a efeitos que exigem metabolismo (modelado como poder).
    { type: "ability", abilityId: "osteon-morto-vivo" },
    { type: "sense", sense: "darkvision", range: 18 },
    // TODO: "Esqueleto" (resistências/penalidades específicas) conforme o livro.
  ],
  supplementSource: "Livro Base",
};
