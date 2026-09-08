// ============================================================
// ATLETA (variante de Lutador) — Heróis de Arton
// ============================================================
//
// PV/PM herdados do Lutador (src/lib/data/classes/lutador.ts); perícias
// fixas mudam de Fortitude+Luta para Atletismo+Luta. Progressão de Briga/
// Poder de Lutador/Corpo Ideal etc. fica para follow-up.

import type { ClassDef } from "./types";

export const ATLETA_VARIANTE: ClassDef = {
  id: "atleta",
  name: "Atleta",
  description:
    "Aventureiro que cultiva o próprio corpo ao limite — corre, salta e nada além de qualquer rival, erguendo pesos impressionantes sem depender de técnicas de luta. Variante de Lutador focada em proezas físicas.",

  // PV/PM idênticos ao Lutador básico (src/lib/data/classes/lutador.ts).
  pvBase: 20,
  pvPerLevel: 5,
  pmPerLevel: 3,
  pmAttribute: null,
  pmAttributePerLevel: null,

  // Fonte explícita: "Atletismo (For) e Luta (For), mais 4 a sua escolha"
  // (fixedSkills difere do Lutador básico, que fixa Fortitude+Luta).
  trainedSkillsCount: 4,
  skillList: [
    "Acrobacia", "Adestramento", "Cavalgar", "Cura", "Fortitude",
    "Iniciativa", "Intimidação", "Ofício", "Percepção", "Pilotagem",
    "Pontaria", "Reflexos",
  ],
  fixedSkills: ["Atletismo", "Luta"],

  // Fonte explícita: "Proficiências. Nenhuma." (difere do Lutador básico,
  // que tem simple-weapons).
  proficiencyIds: ["simple-weapons", "light-armor"],

  grantsByLevel: {
    1: [{ type: "ability", abilityId: "facanha-atletica" }],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
