import type { ClassDef } from "./types";
export const CAVALEIRO: ClassDef = {

    id:"cavaleiro",
    name:"Cavaleiro",
    description:
      "Combatente nobre e honrado, herdeiro da tradição da cavalaria, que defende os inocentes por juramento.",
    pvBase:20,
    pvPerLevel:5,
    pmPerLevel:3,
    proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor", "heavy-armor", "shields"],
    trainedSkillsCount:2,
    fixedSkills:["Fortitude","Luta"],
    skillList:[
        "Adestramento","Atletismo","Cavalgar","Diplomacia","Guerra","Iniciativa",
        "Intimidação","Nobreza","Percepção","Vontade"
    ],

    grantsByLevel: {
        1: [
          { type: "ability", abilityId: "codigo-de-honra" },
          { type: "ability", abilityId: "baluarte" },
        ],
    },
    pmAttribute: null,
    pmAttributePerLevel: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico",
    completeness: "partial",
}