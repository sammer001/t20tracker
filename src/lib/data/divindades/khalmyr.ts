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
    races: ["suraggel aggelus", "anao"],
    classes: ["paladino", "clerigo", "guerreiro", "cavaleiro", "nobre"],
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
  obrigacoes:
    "Não podem recusar pedidos de ajuda feitos por pessoas inocentes. Devem cumprir as ordens de superiores na hierarquia da igreja (qualquer devoto de Khalmyr de nível maior) e só podem usar itens mágicos criados por devotos do mesmo deus.",
  crencas:
    "Praticar a caridade e o altruísmo. Defender a lei, a ordem e os necessitados. Combater a mentira, o crime e o mal. Oferecer clemência, perdão e redenção. Lutar o bom combate.",
  domainTheme: "justica",
};
