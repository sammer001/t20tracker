import type { ClassDef } from "./types";
export const PALADINO: ClassDef = {


    id:"paladino",
    name:"Paladino",
    description:"TODO",
    pvBase:20,
    pvPerLevel:5,
    pmPerLevel:3,
    fixedSkills:["Luta","Vontade"],
    trainedSkillsCount:2,
    skillList:[
        "Adestramento","Atletismo","Cavalgar","Cura","Diplomacia","Fortitude",
        "Guerra","Iniciativa","Intuição","Nobreza","Percepção","Religião"
    ],
    proficiencyIds:["martial-weapons","heavy-armor","shields"],

    grantsByLevel: {}, // TODO: Abençoado e demais habilidades de nível
    // Devoto OBRIGATÓRIO (escolhe um deus), porém SEM acesso a magias:
    // isDivineCaster marca a devoção automática; isCaster controla o grimório.
    pmAttribute: null,
    isCaster: false,
    isDivineCaster: true,
    supplementSource: "Livro Básico"
}