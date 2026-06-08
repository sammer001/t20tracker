// ============================================================
// TENEBRA — Deusa das Trevas (energia negativa)
// ============================================================
// Caso-teste: energia negativa fixa + restrição diurna (flavor nas
// obrigações licenciadas).

import type { Divindade } from "../../../types/devotion";

export const TENEBRA: Divindade = {
  id: "tenebra",
  nome: "Tenebra",
  dominio: "Trevas",
  devotos: {
    races: ["osteon", "suraggel"],
    classes: ["clerigo"],
  },
  canalizarEnergia: "negativa",
  armaPreferida: "Foice",
  poderesConcedidos: ["tenebra-manto-das-sombras", "tenebra-resistencia-sombria"],
  // Inclui a restrição diurna (não conjurar sob luz do sol) — texto do livro.
  obrigacoes: "// TODO: preencher do livro (conteúdo licenciado — inclui restrição diurna).",
  crencas: "// TODO: preencher do livro (conteúdo licenciado).",
  domainTheme: "trevas",
};
