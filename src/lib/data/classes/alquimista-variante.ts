// ============================================================
// ALQUIMISTA (variante de Inventor) — Heróis de Arton
// ============================================================
//
// PV/PM/perícias herdados do Inventor (src/lib/data/classes/inventor.ts);
// a única mudança de "Características de Classe" é o Ofício inicial
// (alquimista, em vez de livre) e a ausência de proficiência com armas
// simples. Progressão de Engenhosidade/Poder de Inventor/emulsões etc.
// fica para follow-up.

import type { ClassDef } from "./types";

export const ALQUIMISTA_VARIANTE: ClassDef = {
  id: "alquimista",
  name: "Alquimista",
  description:
    "Inventor que busca a transcendência espiritual através da alquimia: cada preparado carrega um componente místico capaz de afetar a alma de quem o usa. Variante de Inventor com Ofício inicial em alquimista.",

  // PV/PM idênticos ao Inventor básico (src/lib/data/classes/inventor.ts).
  pvBase: 12,
  pvPerLevel: 3,
  pmPerLevel: 4,
  pmAttribute: null,
  pmAttributePerLevel: null,

  // Perícias idênticas ao Inventor básico (fixedSkills/skillList/trainedSkillsCount);
  // o Ofício treinado inicial é fixado em "alquimista" pela ficha, não pelo catálogo.
  trainedSkillsCount: 4,
  skillList: [
    "Conhecimento", "Cura", "Diplomacia", "Fortitude", "Iniciativa",
    // Ofício fora da lista de escolha, como no Inventor básico: já é treinada
    // de graça (aqui fixada em alquimista pelo livro).
    "Investigação", "Luta", "Misticismo", "Pilotagem",
    "Percepção", "Pontaria",
  ],
  fixedSkills: ["Ofício", "Vontade"],

  // Fonte explícita: "Proficiências. Nenhuma." (difere do Inventor básico,
  // que tem simple-weapons).
  proficiencyIds: ["simple-weapons", "light-armor"],

  grantsByLevel: {
    1: [{ type: "ability", abilityId: "laboratorio-pessoal" }],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
