import type { ClassDef } from "./types";
export const NOBRE: ClassDef = {


    id:"nobre",
    name:"Nobre",
    description:
      "Herói de linhagem prestigiada, com recursos, educação e contatos sociais que a maioria dos aventureiros não tem.",
    pvBase:16,
    pvPerLevel:4,
    pmPerLevel:4,
    fixedSkills:["Vontade"],
    trainedSkillsCount:4,
    skillList:[
        "Adestramento","Atuação","Cavalgar","Conhecimento","Diplomacia","Enganação",
        "Fortitude","Guerra","Iniciativa","Intimidação","Intuição","Investigação",
        "Jogatina","Luta","Nobreza","Ofício","Percepção","Pontaria"
    ],
    grantsByLevel:{
        1:[
          {type:"skillChoice",choiceId:"nobre-pericia-social",pick:1,options:["Diplomacia","Intimidação"]},
          { type: "ability", abilityId: "autoconfianca" },
          { type: "ability", abilityId: "espolio" },
          { type: "ability", abilityId: "orgulho" },
        ]
    },
    proficiencyIds:["martial-weapons","heavy-armor","shields"],

    pmAttribute: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico"
}