// ============================================================
// MACHADO DE PEDRA (variante de Bárbaro) — Heróis de Arton
// ============================================================
//
// PV/PM herdados do Bárbaro (src/lib/data/classes/barbaro.ts).
// trainedSkillsCount e proficiencyIds são MENORES que o Bárbaro básico —
// mudança explícita do livro (bárbaro primitivo, sem proficiência com
// armas simples nem armas marciais; a habilidade "Machado de Pedra"
// concede acesso a um subconjunto fixo de armas simples em vez de uma
// proficiência ampla).

import type { ClassDef } from "./types";

export const MACHADO_PEDRA_VARIANTE: ClassDef = {
  id: "machado-pedra",
  name: "Machado de Pedra",
  description:
    "O mais primitivo dos bárbaros de Arton: vem de comunidades sem contato com forasteiros, sem metalurgia ou agricultura, confiando em implementos de pedra e osso e na fúria mais pura para sobreviver.",

  // PV/PM idênticos ao Bárbaro básico (src/lib/data/classes/barbaro.ts).
  pvBase: 24,
  pvPerLevel: 6,
  pmPerLevel: 3,
  pmAttribute: null,
  pmAttributePerLevel: null,

  // Fonte explícita: "Fortitude (Con) e Luta (For), mais 2 a sua escolha"
  // (trainedSkillsCount reduzido de 4 para 2 em relação ao Bárbaro básico;
  // fixedSkills idênticas).
  trainedSkillsCount: 2,
  skillList: [
    "Adestramento", "Atletismo", "Cavalgar", "Iniciativa", "Intimidação",
    "Ofício", "Percepção", "Pontaria", "Sobrevivência", "Vontade",
  ],
  fixedSkills: ["Fortitude", "Luta"],

  // Fonte explícita: "Proficiências. Escudos." (o Bárbaro básico tem
  // martial-weapons + shields; aqui só escudos — armas ficam restritas
  // ao subconjunto da habilidade "Machado de Pedra", modelada como poder
  // de 1º nível, não como proficiência ampla).
  proficiencyIds: ["shields"],

  grantsByLevel: {
    1: [
      // "Fúria. Como o bárbaro básico." — mesma habilidade da classe-mãe.
      { type: "ability", abilityId: "furia" },
      { type: "ability", abilityId: "machado-de-pedra" },
    ],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
