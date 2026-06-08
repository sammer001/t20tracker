// ============================================================
// GUERREIRO — combatente marcial (não conjura)
// ============================================================

import type { ClassDef } from "./types";

export const GUERREIRO: ClassDef = {
  id: "guerreiro",
  name: "Guerreiro",
  description:
    "Mestre das armas e armaduras. Confia no aço, na disciplina e no treino exaustivo para dominar qualquer campo de batalha.",

  pvBase: 20,
  pvPerLevel: 5,
  pmPerLevel: 3,
  pmAttribute: null, // não conjura — PM sem bônus de atributo-chave

  trainedSkillsCount: 2,
  skillList: [
    "Atletismo", "Cavalgar", "Fortitude", "Guerra",
    "Intimidação", "Luta", "Ofício", "Pontaria",
  ],
  fixedSkills: [],

  proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor", "heavy-armor", "shields"],

  grantsByLevel: {
    1: [
      // Reaproveita as habilidades já modeladas em constants/classAbilities.
      { type: "ability", abilityId: "guerreiro-ataque-especial" },
      { type: "ability", abilityId: "guerreiro-aparar" },
    ],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Livro Básico",
};
