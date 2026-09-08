import type { ClassDef } from "./types";
export const NOBRE: ClassDef = {

    id:"nobre",
    name:"Nobre",
    description:
      "Herói de linhagem prestigiada, com recursos, educação e contatos sociais que a maioria dos aventureiros não tem.",
    pvBase:16,
    pvPerLevel:4,
    pmPerLevel:4,
    fixedSkills:["Nobreza", "Vontade"],
    trainedSkillsCount:8,
    skillList:[
        "Adestramento","Atletismo","Atuação","Cavalgar","Conhecimento","Diplomacia",
        "Enganação","Guerra","Iniciativa","Intimidação","Intuição","Jogatina",
        "Luta","Misticismo","Ofício","Percepção","Pontaria","Reflexos"
    ],
    grantsByLevel:{
        1:[
          { type: "ability", abilityId: "autoconfianca" },
          { type: "ability", abilityId: "espolio" },
          { type: "ability", abilityId: "orgulho" },
        ]
    },
    // O Básico dá "Nenhuma" proficiência ao Nobre; a convenção da base é
    // representar isso como armas simples (mesmo caso do Arcanista).
    proficiencyIds: ["simple-weapons", "light-armor"],

    pmAttribute: null,
    pmAttributePerLevel: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico"
}
