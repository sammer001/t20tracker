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

  // Progressão de magias (tabela do livro). A linha-base aqui é a do
  // BRUXO/MAGO — "uma magia por nível", começando com 3 no 1º. Os outros dois
  // caminhos ajustam por cima, via `spell.bonusKnown` em arcanePathGrants:
  // o Mago soma +1 a cada círculo novo, o Feiticeiro só aprende em níveis
  // ímpares (e por isso subtrai). A tabela não pode ser por caminho porque
  // caminho é escolha do jogador, e `magias` é da classe.
  magias: {
    atributoChave: "int",
    conhecidasPorNivel: Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [i + 1, 3 + i])
    ),
    // 1º/1 · 5º/2 · 9º/3 · 13º/4 · 17º/5
    circuloMaxPorNivel: { 1: 1, 5: 2, 9: 3, 13: 4, 17: 5 },
  },

  isCaster: true,
  isDivineCaster: false,
  supplementSource: "Livro Básico",
};
