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
  pmAttributePerLevel: null,

  trainedSkillsCount: 2,
  // Lista do livro (04-classes/09-guerreiro.md). Fortitude saiu da lista de
  // escolha porque é treinada de graça.
  skillList: [
    "Adestramento", "Atletismo", "Cavalgar", "Guerra", "Iniciativa",
    "Intimidação", "Ofício", "Percepção", "Pontaria", "Reflexos",
  ],
  // Livro: "Luta OU Pontaria, Fortitude". Fortitude é fixa; a outra é escolha
  // de 1º nível (mesmo desenho do Bucaneiro e do Caçador) — antes a classe não
  // treinava perícia nenhuma automaticamente.
  fixedSkills: ["Fortitude"],

  proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor", "heavy-armor", "shields"],

  grantsByLevel: {
    1: [
      { type: "skillChoice", choiceId: "guerreiro-pericia-combate", pick: 1, options: ["Luta", "Pontaria"] },
      // Reaproveita as habilidades já modeladas em constants/classAbilities.
      { type: "ability", abilityId: "guerreiro-ataque-especial" },
      { type: "ability", abilityId: "guerreiro-aparar" },
    ],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Livro Básico",
};
