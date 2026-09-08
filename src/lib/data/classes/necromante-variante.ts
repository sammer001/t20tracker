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
  // Herdado da classe-mãe; não conferido contra Heróis de Arton.
  pmAttributePerLevel: "chave",

  // "Misticismo (Int) e Vontade (Sab), mais 2 a sua escolha entre..."
  trainedSkillsCount: 2,
  skillList: [
    "Conhecimento", "Cura", "Diplomacia", "Enganação", "Fortitude", "Iniciativa",
    "Intimidação", "Intuição", "Investigação", "Nobreza", "Ofício", "Percepção",
  ],
  fixedSkills: ["Misticismo", "Vontade"],

  // "Proficiências. Como o arcanista básico." → arcanista.ts
  proficiencyIds: ["simple-weapons"],

  grantsByLevel: {
    1: [
      // "Magias. Como o arcanista básico." — acesso à lista arcana inteira,
      // com a restrição de escola (sem Encantamento, metade Necromancia)
      // ficando para o passe de grants completo (Caminho do Necromante).
      { type: "spellAccess", traditions: ["arcana"] },
      { type: "ability", abilityId: "necromante-caminho-da-morte" },
    ],
  },

  isCaster: true,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
