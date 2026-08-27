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
  poderesConcedidos: [
    "coragem-total",
    "khalmyr-dom-da-verdade",
    "khalmyr-espada-justiceira",
    "khalmyr-reparar-injustica",
    "khalmyr-dom-da-vontade",
    "jurista-divino",
    "khalmyr-pilar-de-heredrimm",
    "khalmyr-quebrar-encanto",
  ],
  obrigacoes: "Texto ainda não cadastrado — consulte o Livro Básico.",
  crencas: "Texto ainda não cadastrado — consulte o Livro Básico.",
  domainTheme: "justica",
  completeness: "placeholder",
};
