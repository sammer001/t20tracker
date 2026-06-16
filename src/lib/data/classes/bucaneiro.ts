import type { ClassDef } from "./types";
export const BUCANEIRO: ClassDef = {

    id:"bucaneiro",
    name:"Bucaneiro",
    description:"TODO",
    pvBase:16,
    pvPerLevel:4,
    pmPerLevel:3,
    fixedSkills:["Reflexos"],
    trainedSkillsCount:4,
    skillList:[
        "Acrobacia", "Atletismo", "Atuação","Enganação","Fortitude",
        "Furtividade", "Iniciativa", "Intimidação", "Jogatina", "Luta",
        "Ofício", "Percepção","Pilotagem", "Pontaria"  
    ],
    proficiencyIds:["martial-weapons"],
  grantsByLevel: {
    1: [{type: "skillChoice",choiceId:"bucaneiro-pericia-combate",pick: 1,options:["Luta","Pontaria"],}],
      },

      pmAttribute: null,
      isCaster: false,
      isDivineCaster: false,
      supplementSource: "Livro Básico"
    }