import type { ClassDef } from "./types";
export const INVENTOR: ClassDef = {

    id:"inventor",
    name:"Inventor",
    description:"TODO",
    pvBase:12,
    pvPerLevel:3,
    pmPerLevel:4,
    fixedSkills:["Ofício","Vontade"],
    trainedSkillsCount:4,
    skillList:[
    "Conhecimento",
    "Cura",
    "Diplomacia",
    "Fortitude",
    "Iniciativa",
    "Investigação",
    "Luta",
    "Misticismo",
    "Ofício",
    "Pilotagem",
    "Percepção",
    "Pontaria"
    ],
    proficiencyIds:["simple-weapons"],

    grantsByLevel: {}, // TODO: Engenhocas e demais habilidades de nível
    pmAttribute: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico"
}