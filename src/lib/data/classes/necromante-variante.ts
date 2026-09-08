// ============================================================
// NECROMANTE — variante de Arcanista (Heróis de Arton)
// ============================================================
//
// Arcanista focado em necromancia e mortos-vivos. PV/PM/proficiências
// idênticos ao arcanista básico (arcanista.ts); perícias e progressão
// de magia ajustadas pelo livro (o "Caminho do Necromante" substitui o
// Caminho do Arcanista — gastar PV para lançar magias, não modelado
// nesta passada estrutural).

import type { ClassDef } from "./types";

export const NECROMANTE_VARIANTE: ClassDef = {
  id: "necromante",
  name: "Necromante",
  description:
    "Arcanista que estuda a vida, a morte e todos os estados intermediários, acessando sua magia por meio de uma conexão com a morte em vez do Caminho do Arcanista tradicional.",

  // "Pontos de Vida. Como o arcanista básico." → arcanista.ts
  pvBase: 8,
  pvPerLevel: 2,
  // "Pontos de Mana. Como o arcanista básico." → arcanista.ts
  pmPerLevel: 6,
  // "Seu atributo-chave para magias é Inteligência." — igual ao padrão do arcanista.
  pmAttribute: "int",
  // "Pontos de Mana. Como o arcanista básico" → 6 PM + atributo-chave por
  // nível. Aqui é "int" seco, e não "chave" como no Arcanista: o Caminho do
  // Necromante substitui o Caminho do Arcanista e fixa Inteligência, então não
  // existe o Feiticeiro para trocar a chave por Carisma.
  pmAttributePerLevel: "int",

  // "Misticismo (Int) e Vontade (Sab), mais 2 a sua escolha entre..."
  trainedSkillsCount: 2,
  skillList: [
    "Conhecimento", "Cura", "Diplomacia", "Enganação", "Fortitude", "Iniciativa",
    "Intimidação", "Intuição", "Investigação", "Nobreza", "Ofício", "Percepção",
  ],
  fixedSkills: ["Misticismo", "Vontade"],

  // "Proficiências. Como o arcanista básico." → arcanista.ts
  proficiencyIds: ["simple-weapons", "light-armor"],

  grantsByLevel: {
    1: [
      // "Magias. Como o arcanista básico." — acesso à lista arcana inteira,
      // com a restrição de escola (sem Encantamento, metade Necromancia)
      // ficando para o passe de grants completo (Caminho do Necromante).
      { type: "spellAccess", traditions: ["arcana"] },
      { type: "ability", abilityId: "necromante-caminho-da-morte" },
    ],
  },

  // "Magias. Como o arcanista básico." — mesma tabela do arcanista.ts: começa
  // com 3 magias de 1º círculo e aprende uma por nível; círculos em 1/5/9/13/17.
  magias: {
    atributoChave: "int",
    conhecidasPorNivel: Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [i + 1, 3 + i])
    ),
    circuloMaxPorNivel: { 1: 1, 5: 2, 9: 3, 13: 4, 17: 5 },
  },

  isCaster: true,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
