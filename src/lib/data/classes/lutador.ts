import type { ClassDef } from "./types";
export const LUTADOR: ClassDef = {

    id:"lutador",
    name:"Lutador",
    description:"TODO",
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
    proficiencyIds:["simple-weapons"],

    grantsByLevel: {}, // TODO: Briga e demais habilidades de nível
    pmAttribute: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico"
}