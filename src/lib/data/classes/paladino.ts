import type { ClassDef } from "./types";
export const PALADINO: ClassDef = {


    id:"paladino",
    name:"Paladino",
    description:
      "Soldado a serviço do bem e da justiça, campeão divino escolhido pelos deuses para defender os inocentes.",
    pvBase:20,
    pvPerLevel:5,
    pmPerLevel:3,
    fixedSkills:["Luta","Vontade"],
    trainedSkillsCount:2,
    skillList:[
        "Adestramento","Atletismo","Cavalgar","Cura","Diplomacia","Fortitude",
        "Guerra","Iniciativa","Intuição","Nobreza","Percepção","Religião"
    ],
    proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor", "heavy-armor", "shields"],

    grantsByLevel: {
        1: [
            { type: "ability", abilityId: "golpe-divino" },
            { type: "ability", abilityId: "abençoado" },
            { type: "ability", abilityId: "codigo-do-heroi" },
            // 2º nível no livro; o catálogo só declara a faixa de nível 1,
            // então entra aqui — a habilidade se protege sozinha, porque a
            // tabela de cura dela começa no 2º.
            { type: "ability", abilityId: "cura-pelas-maos" },
        ],
    },
    // Devoto OBRIGATÓRIO (escolhe um deus), porém SEM acesso a magias:
    // isDivineCaster marca a devoção automática; isCaster controla o grimório.
    pmAttribute: null,
    pmAttributePerLevel: null,
    isCaster: false,
    isDivineCaster: true,
    supplementSource: "Livro Básico"
}