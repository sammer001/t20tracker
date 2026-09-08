// ============================================================
// INOVADOR (variante de Guerreiro) — Heróis de Arton
// ============================================================
//
// PV/PM/proficiências herdados do Guerreiro (src/lib/data/classes/
// guerreiro.ts). Perícias: o livro pede "Luta OU Pontaria" (escolha
// forçada) + Acrobacia fixa + 2 livres — a escolha forçada é um
// skillChoice de 1º nível, como no Guerreiro, Bucaneiro e Caçador.

import type { ClassDef } from "./types";

export const INOVADOR_VARIANTE: ClassDef = {
  id: "inovador",
  name: "Inovador",
  description:
    "Guerreiro que rejeita tudo que já existe em combate: usa armas esquisitas, manobras complicadas e armaduras chamativas, tornando-se imprevisível — o mestre do inédito no campo de batalha.",

  // PV/PM idênticos ao Guerreiro básico (src/lib/data/classes/guerreiro.ts).
  pvBase: 20,
  pvPerLevel: 5,
  pmPerLevel: 3,
  pmAttribute: null,
  pmAttributePerLevel: null,

  // Fonte explícita: "Luta (For) ou Pontaria (Des) e Acrobacia (Des), mais
  // 2 a sua escolha". Acrobacia é fixa, Luta-ou-Pontaria é o skillChoice de
  // 1º nível, e sobram DUAS escolhas livres (eram três, porque a escolha
  // forçada estava diluída no pool). Luta e Pontaria continuam na lista: o
  // livro as oferece também entre as opções livres.
  trainedSkillsCount: 2,
  skillList: [
    "Adestramento", "Atletismo", "Conhecimento", "Fortitude", "Guerra",
    "Iniciativa", "Intimidação", "Investigação", "Luta", "Ofício",
    "Pontaria", "Reflexos",
  ],
  fixedSkills: ["Acrobacia"],

  // Fonte explícita: "Proficiências. Como o guerreiro básico."
  proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor", "heavy-armor", "shields"],

  grantsByLevel: {
    1: [
      {
        type: "skillChoice",
        choiceId: "inovador-pericia-combate",
        pick: 1,
        options: ["Luta", "Pontaria"],
      },
      { type: "ability", abilityId: "do-bom-e-do-melhor" },
    ],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
