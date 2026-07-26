// ============================================================
// CLÉRIGO — conjurador divino, devoto automático (PoC da Parte A)
// ============================================================
//
// Prova de que o catálogo conversa com o sistema de Devoção:
// isDivineCaster = true marca o Clérigo como devoto obrigatório
// (a UI exige a escolha de um deus), e pmAttribute = "wis" garante
// que suas magias divinas usem Sabedoria.

import type { ClassDef } from "./types";

export const CLERIGO: ClassDef = {
  id: "clerigo",
  name: "Clérigo",
  description:
    "Sacerdote que canaliza o poder de uma divindade. Cura e protege aliados, ou destroça inimigos com a fúria sagrada de seu deus. Conjura magias divinas usando Sabedoria.",

  pvBase: 16,
  pvPerLevel: 4,
  pmPerLevel: 3,
  pmAttribute: "wis",

  trainedSkillsCount: 2,
  skillList: [
    "Diplomacia", "Fortitude", "Intuição", "Luta",
    "Misticismo", "Nobreza", "Religião", "Vontade",
  ],
  fixedSkills: ["Religião"],

  proficiencyIds: ["simple-weapons", "light-armor", "heavy-armor", "shields"],

  grantsByLevel: {
    1: [
      // Acesso à lista divina inteira (espelha CLASS_SPELL_TRADITIONS).
      { type: "spellAccess", traditions: ["divina"] },
      // Habilidades iniciais (texto licenciado fica nas constantes de Ability).
      { type: "ability", abilityId: "clerigo-magias-divinas" },
      { type: "ability", abilityId: "clerigo-poderes-concedidos" }, // ver Devoção
      { type: "ability", abilityId: "clerigo-devoto-fiel" }, // paridade com CLASS_ABILITIES (legado)
      // (Religião é treinada via fixedSkills → classDefGrants emite o grant.)
    ],
  },

  isCaster: true,
  isDivineCaster: true,
  supplementSource: "Livro Básico",
  completeness: "partial",
};
