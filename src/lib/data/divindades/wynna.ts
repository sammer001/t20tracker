// ============================================================
// WYNNA — Deusa da Magia (canalização à escolha)
// ============================================================
// Caso-teste de ELEGIBILIDADE: devotos restritos a um conjunto específico
// de raças/classes (elfos, golens, qareen, sílfides / arcanistas, bardos).
// canalizarEnergia "escolha" exercita o nó de choice positiva/negativa.

import type { Divindade } from "../../../types/devotion";

export const WYNNA: Divindade = {
  id: "wynna",
  nome: "Wynna",
  dominio: "Magia",
  devotos: {
    races: ["elfo", "golem", "qareen", "silfide"],
    classes: ["arcanista", "bardo"],
  },
  canalizarEnergia: "escolha",
  armaPreferida: "Adaga",
  poderesConcedidos: ["wynna-dom-da-magia", "wynna-bencao-arcana"],
  obrigacoes: "// TODO: preencher do livro (conteúdo licenciado).",
  crencas: "// TODO: preencher do livro (conteúdo licenciado).",
  domainTheme: "magia",
};
