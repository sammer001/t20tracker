// ============================================================
// ARCANISTA — conjurador arcano (Mago / Bruxo / Feiticeiro)
// ============================================================
//
// Demonstra um nó de 'choice' DENTRO dos grants de nível: o Caminho
// do Arcanista é uma escolha resolvida pelo mesmo motor (resolvedChoices),
// exatamente como a distribuição de atributos racial e a Origem.

import type { ClassDef } from "./types";

export const ARCANISTA: ClassDef = {
  id: "arcanista",
  name: "Arcanista",
  description:
    "Manipulador das energias arcanas. Trilha o Caminho do Mago (estudo), do Bruxo (pacto) ou do Feiticeiro (sangue), definindo como aprende e conjura suas magias.",

  pvBase: 8,
  pvPerLevel: 2,
  pmPerLevel: 6,
  pmAttribute: "int", // padrão (Mago); Bruxo/Feiticeiro usam CAR — ver Caminho

  trainedSkillsCount: 4,
  skillList: [
    "Conhecimento", "Diplomacia", "Enganação", "Guerra",
    "Intuição", "Investigação", "Misticismo", "Nobreza", "Vontade",
  ],
  fixedSkills: ["Misticismo"],

  proficiencyIds: ["simple-weapons"],

  grantsByLevel: {
    1: [
      // Acesso à lista arcana inteira (espelha CLASS_SPELL_TRADITIONS).
      { type: "spellAccess", traditions: ["arcana"] },
      // (Misticismo é treinada via fixedSkills → classDefGrants emite o grant.)
      // Caminho do Arcanista: escolha resolvida via resolvedChoices.
      // Resolver "mago" injeta { item: Grimório } + { spell: bonusKnown 1 }.
      {
        type: "choice",
        choiceId: "arcanista-caminho",
        pick: 1,
        options: [
          { type: "ability", abilityId: "arcanista-caminho:bruxo" },
          { type: "ability", abilityId: "arcanista-caminho:mago" },
          { type: "ability", abilityId: "arcanista-caminho:feiticeiro" },
        ],
      },
    ],
  },

  isCaster: true,
  isDivineCaster: false,
  supplementSource: "Livro Básico",
};
