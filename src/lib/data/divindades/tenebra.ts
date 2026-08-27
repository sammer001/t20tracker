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
    races: ["osteon", "suraggel sulfure"],
    classes: ["clerigo"],
  },
  canalizarEnergia: "negativa",
  armaPreferida: "Foice",
  poderesConcedidos: [
    "tenebra-caricia-sombria",
    "tenebra-manto-da-penumbra",
    "tenebra-visao-nas-trevas",
    "tenebra-zumbificar",
    "tenebra-adaga-noturna",
    "tenebra-armadura-de-ossos",
    "tenebra-passo-sombrio",
    "tenebra-toque-de-nao-vida",
  ],
  // Inclui a restrição diurna (não conjurar sob luz do sol) — texto do livro.
  obrigacoes: "Texto ainda não cadastrado (inclui restrição diurna) — consulte o Livro Básico.",
  crencas: "Texto ainda não cadastrado — consulte o Livro Básico.",
  domainTheme: "trevas",
  completeness: "placeholder",
};
