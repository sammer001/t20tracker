// ============================================================
// TREINADOR — mestre de feras e invocador de parceiros (Heróis de Arton)
// ============================================================
//
// Classe totalmente nova (não é variante). PV/PM/perícias/proficiências
// modelados nesta fatia; "Melhor Amigo" (sistema de parceiro customizável)
// e a progressão completa de Domar Criatura/Poderes de Treinador ficam
// para um follow-up (ver relatório da tarefa).

import type { ClassDef } from "./types";

export const TREINADOR: ClassDef = {
  id: "treinador",
  name: "Treinador",
  description:
    "Mestre das criaturas ferais que compartilham Arton com os povos humanoides. Convoca e comanda animais, monstros e outras feras como combatentes, montarias ou mascotes, guiando-os em combate com seu Carisma.",

  pvBase: 12,
  pvPerLevel: 3,
  pmPerLevel: 4,
  pmAttribute: "cha",
  pmAttributePerLevel: null,

  trainedSkillsCount: 4,
  skillList: [
    "Atletismo", "Cavalgar", "Diplomacia", "Guerra", "Iniciativa",
    "Intimidação", "Intuição", "Luta", "Ofício", "Percepção",
    "Pontaria", "Reflexos", "Religião", "Sobrevivência",
  ],
  fixedSkills: ["Adestramento", "Vontade"],

  proficiencyIds: ["simple-weapons", "light-armor"],

  grantsByLevel: {
    1: [{ type: "ability", abilityId: "direcionar" }],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
