import type { ClassDef } from "./types";
export const LADINO: ClassDef = {
    

    id:"ladino",
    name:"Ladino",
    description:"TODO",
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
    proficiencyIds:["simple-weapons"],

    grantsByLevel: {
      // Definições (texto, choiceType "skills" do Especialista) ficam em
      // CLASS_ABILITIES; aqui o catálogo EMITE os grants. A sub-escolha das 2
      // perícias do Especialista continua na UI (SkillsChoice), via mesmo id.
      1: [
        { type: "ability", abilityId: "ladino-ataque-furtivo" },
        { type: "ability", abilityId: "ladino-especialista" },
      ],
    }, // TODO: habilidades de níveis 2+ conforme o livro
    pmAttribute: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico"
}