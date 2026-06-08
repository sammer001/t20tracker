// ============================================================
// KHALMYR — Deus da Justiça (energia positiva)
// ============================================================
// Caso-teste: disponível para Paladino (devotos.classes).

import type { Divindade } from "../../../types/devotion";

export const KHALMYR: Divindade = {
  id: "khalmyr",
  nome: "Khalmyr",
  dominio: "Justiça",
  devotos: {
    races: [],
    classes: ["paladino", "clerigo", "guerreiro", "cavaleiro"],
  },
  canalizarEnergia: "positiva",
  armaPreferida: "Espada longa",
  poderesConcedidos: ["khalmyr-dom-da-cura", "khalmyr-laminas-da-justica"],
  obrigacoes: "// TODO: preencher do livro (conteúdo licenciado).",
  crencas: "// TODO: preencher do livro (conteúdo licenciado).",
  domainTheme: "justica",
};
