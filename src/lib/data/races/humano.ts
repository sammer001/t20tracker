// ============================================================
// HUMANO — distribui bônus de atributo livremente (attributeChoice)
// ============================================================
//
// "+1 em três atributos diferentes, à sua escolha." Modelado com o
// açúcar attributeChoice (sem exclusões) — o resolvedor desugar para
// um 'choice' de pick 3, e a UI cobra a escolha como qualquer outra.

import type { RaceDef } from "./types";

export const HUMANO: RaceDef = {
  id: "humano",
  name: "Humano",
  description:
    "Versáteis e ambiciosos, os humanos são o povo mais numeroso e adaptável de Arton. Prosperam em qualquer caminho que escolham trilhar.",
  creatureType: "Humanoide",
  size: "Médio",
  grants: [
    // Versátil: +1 em três atributos distintos, à escolha do jogador.
    { type: "attributeChoice", choiceId: "race:humano:boost", value: 1, count: 3 },
    { type: "ability", abilityId: "humano-versatil" },
    // TODO: "Procedência" (perícia/poder por região) conforme o livro.
  ],
  supplementSource: "Livro Básico",
};
