import type { ClassDef } from "./types";
export const CACADOR: ClassDef = {

    id:"cacador",
    name:"Caçador",
    description:
      "Especialista em sobrevivência nos ermos, que estuda, persegue e mata suas presas com paciência e astúcia.",
    pvBase:16,
    pvPerLevel:4,
    pmPerLevel:4,
    proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor", "shields"],
    trainedSkillsCount:6,
    fixedSkills:["Sobrevivência"],
    skillList:[
        "Adestramento", "Atletismo", "Cavalgar", "Cura", "Fortitude", "Furtividade", "Iniciativa",
        "Investigação", "Luta", "Ofício", "Percepção", "Pontaria", "Reflexos"],
    grantsByLevel:{
        1: [
          {type:"skillChoice",choiceId:"cacador-pericia-combate",pick:1,options:["Luta","Pontaria"]},
          { type: "ability", abilityId: "marca-da-presa" },
          { type: "ability", abilityId: "rastreador" },
        ]
    },

    pmAttribute: null,
    pmAttributePerLevel: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico"
}