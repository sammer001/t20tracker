import type { ClassDef } from "./types";
export const LADINO: ClassDef = {
    

    id:"ladino",
    name:"Ladino",
    description:
      "O mais esperto, discreto e malandro dos heróis, especializado em furtividade, ladinagem e golpes certeiros.",
    pvBase:12,
    pvPerLevel:3,
    pmPerLevel:4,
    fixedSkills:["Ladinagem","Reflexos"],
    trainedSkillsCount:8,
    skillList:[
    "Acrobacia",
    "Atletismo",
    "Atuação",
    "Cavalgar",
    "Conhecimento",
    "Diplomacia",
    "Enganação",
    "Furtividade",
    "Iniciativa",
    "Intimidação",
    "Intuição",
    "Investigação",
    "Jogatina",
    "Luta",
    "Ofício",
    "Percepção",
    "Pilotagem",
    "Pontaria"
    ],
    proficiencyIds: ["simple-weapons", "light-armor"],

    grantsByLevel: {
      // Definições (texto, choiceType "skills" do Especialista) ficam em
      // CLASS_ABILITIES; aqui o catálogo EMITE os grants. A sub-escolha das 2
      // perícias do Especialista continua na UI (SkillsChoice), via mesmo id.
      1: [
        { type: "ability", abilityId: "ladino-ataque-furtivo" },
        { type: "ability", abilityId: "ladino-especialista" },
      ],
    },
    pmAttribute: null,
    pmAttributePerLevel: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico",
    completeness: "partial",
}