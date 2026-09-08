import type { ClassDef } from "./types";
export const LUTADOR: ClassDef = {

    id:"lutador",
    name:"Lutador",
    description:
      "Especialista em combate desarmado que enfrenta a morte com as próprias mãos, sem proteção nem armas.",
    pvBase:20,
    pvPerLevel:5,
    pmPerLevel:3,
    fixedSkills:["Fortitude", "Luta"],
    trainedSkillsCount:4,
    skillList:[
    "Acrobacia",
    "Adestramento",
    "Atletismo",
    "Enganação",
    "Furtividade",
    "Iniciativa",
    "Intimidação",
    "Ofício",
    "Percepção",
    "Pontaria",
    "Reflexos"
    ],
    proficiencyIds: ["simple-weapons", "light-armor"],

    grantsByLevel: {
        1: [
          { type: "ability", abilityId: "briga" },
          { type: "ability", abilityId: "golpe-relampago" },
        ],
    },
    pmAttribute: null,
    pmAttributePerLevel: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico",
    completeness: "partial",
}