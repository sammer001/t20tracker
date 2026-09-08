import type { ClassDef } from "./types";
export const BUCANEIRO: ClassDef = {

    id:"bucaneiro",
    name:"Bucaneiro",
    description:
      "Aventureiro dos mares e rios — pirata, corsário ou marinheiro que luta com audácia e esperteza.",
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
    proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor"],
  grantsByLevel: {
    1: [
      {type: "skillChoice",choiceId:"bucaneiro-pericia-combate",pick: 1,options:["Luta","Pontaria"],},
      { type: "ability", abilityId: "audacia" },
      { type: "ability", abilityId: "insolencia" },
    ],
      },

      // 3 PM + Carisma por nível (livro). Não conjura, mas o Carisma entra no PM.
      pmAttribute: "cha",
      pmAttributePerLevel: "cha",
      isCaster: false,
      isDivineCaster: false,
      supplementSource: "Livro Básico"
    }