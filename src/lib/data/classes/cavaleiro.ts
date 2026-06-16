import type { ClassDef } from "./types";
export const CAVALEIRO: ClassDef = {

    id:"cavaleiro",
    name:"Cavaleiro",
    description:"TODO",
    pvBase:20,
    pvPerLevel:5,
    pmPerLevel:3,
    proficiencyIds:["martial-weapons", "heavy-armor", "shields"],
    trainedSkillsCount:2,
    fixedSkills:["Fortitude","Luta"],
    skillList:[
        "Adestramento","Atletismo","Cavalgar","Diplomacia","Guerra","Iniciativa",
        "Intimidação","Nobreza","Percepção","Vontade"
    ],

    grantsByLevel: {}, // TODO: Código de Honra e demais habilidades de nível
    pmAttribute: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico"
}