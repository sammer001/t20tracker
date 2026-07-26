import type { ClassDef } from "./types";
export const INVENTOR: ClassDef = {

    id:"inventor",
    name:"Inventor",
    description:
      "Engenheiro e alquimista raro que confia na ciência — ofício, mecânica e engenhocas — para resolver qualquer problema.",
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

    grantsByLevel: {
        1: [
          { type: "ability", abilityId: "engenhosidade-inventor" },
          { type: "ability", abilityId: "prototipo" },
        ],
    },
    pmAttribute: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico",
    completeness: "partial",
}