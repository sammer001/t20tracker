// ============================================================
// BURGUÊS (variante de Nobre) — Heróis de Arton
// ============================================================
//
// PM herdado do Nobre (src/lib/data/classes/nobre.ts); PV é dado
// explicitamente no texto (igual ao do Nobre básico, mas grafado à parte).
// Perícias fixas mudam de {Vontade} para {Diplomacia, Vontade}. Progressão
// de Orgulho/Poder de Nobre/Desmoralizar/Suborno etc. fica para follow-up.

import type { ClassDef } from "./types";

export const BURGUES_VARIANTE: ClassDef = {
  id: "burgues",
  name: "Burguês",
  description:
    "Aventureiro que, como o nobre, usa sua posição social para inspirar e liderar — mas em vez de brasões e linhagem, negocia e compra o que deseja. Variante de Nobre movida a poder econômico.",

  // PV: "Um burguês começa com 12 pontos de vida + Constituição e ganha
  // 3 PV + Constituição por nível" (idêntico ao Nobre básico).
  pvBase: 12,
  pvPerLevel: 3,
  // PM: "Como o nobre básico" (src/lib/data/classes/nobre.ts).
  pmPerLevel: 4,
  pmAttribute: null,
  pmAttributePerLevel: null,

  // Fonte explícita: "Diplomacia (Car) e Vontade (Sab), mais 6 a sua
  // escolha" (fixedSkills difere do Nobre básico, que só fixa Vontade
  // e usa uma escolha adicional Diplomacia-ou-Intimidação).
  trainedSkillsCount: 6,
  skillList: [
    // O livro repete Diplomacia entre as opções, mas ela já é treinada de
    // graça — mesma limpeza feita no Inventor e no Guerreiro.
    "Adestramento", "Atuação", "Cavalgar", "Conhecimento",
    "Enganação", "Fortitude", "Guerra", "Iniciativa", "Intimidação",
    "Intuição", "Investigação", "Jogatina", "Luta", "Nobreza", "Ofício",
    "Percepção", "Pontaria",
  ],
  fixedSkills: ["Diplomacia", "Vontade"],

  // Fonte explícita: "Proficiências. Nenhuma." (difere do Nobre básico,
  // que tem martial-weapons/heavy-armor/shields).
  proficiencyIds: ["simple-weapons", "light-armor"],

  grantsByLevel: {
    1: [{ type: "ability", abilityId: "meios-de-producao" }],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
