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
  // 5 PM por nível — o maior do livro (o seed já tinha 5; aqui estava 3).
  pmPerLevel: 5,
  pmAttribute: "wis",
  pmAttributePerLevel: null,

  trainedSkillsCount: 2,
  // Lista do livro (04-classes/07-clerigo.md). A anterior tinha oito entradas,
  // duas delas (Religião e Vontade) já treinadas de graça, e omitia cinco.
  skillList: [
    "Conhecimento", "Cura", "Diplomacia", "Fortitude", "Iniciativa",
    "Intuição", "Luta", "Misticismo", "Nobreza", "Ofício", "Percepção",
  ],
  fixedSkills: ["Religião", "Vontade"],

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

  // Progressão de magias (04-classes/07-clerigo.md): começa com 3 magias de 1º
  // círculo e aprende UMA POR NÍVEL — no nível L, 3 + (L-1). Círculos a cada
  // quatro níveis: 1º/1, 5º/2, 9º/3, 13º/4, 17º/5.
  magias: {
    atributoChave: "wis",
    conhecidasPorNivel: Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [i + 1, 3 + i])
    ),
    circuloMaxPorNivel: { 1: 1, 5: 2, 9: 3, 13: 4, 17: 5 },
  },

  isCaster: true,
  isDivineCaster: true,
  supplementSource: "Livro Básico",
  completeness: "partial",
};
