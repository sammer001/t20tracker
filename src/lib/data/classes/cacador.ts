import type { ClassDef } from "./types";
export const CACADOR: ClassDef = {

    id:"cacador",
    name:"Caçador",
    description:"TODO",
    pvBase:16,
    pvPerLevel:4,
    pmPerLevel:4,
    proficiencyIds:["martial-weapons", "shields"],
    trainedSkillsCount:6,
    fixedSkills:["Sobrevivência"],
    skillList:[
        "Adestramento", "Atletismo", "Cavalgar", "Cura", "Fortitude", "Furtividade", "Iniciativa",
        "Investigação", "Luta", "Ofício", "Percepção", "Pontaria", "Reflexos"],
    grantsByLevel:{
        1: [{type:"skillChoice",choiceId:"cacador-pericia-combate",pick:1,options:["Luta","Pontaria"]}]
    },

    pmAttribute: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico"
}