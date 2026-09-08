import type { ClassDef } from "./types";

export const BARBARO: ClassDef =   {
    id: "barbaro",
    name: "Bárbaro",
    description:
      "Herói primitivo tomado por uma fúria guerreira em combate, confiando em força e resistência animalescas.",
    pvBase: 24,
    pvPerLevel: 6,
    pmPerLevel: 3,
    trainedSkillsCount: 4,
    skillList: [
      "Adestramento", "Atletismo", "Cavalgar", "Iniciativa", "Intimidação",
      "Ofício", "Percepção", "Pontaria", "Sobrevivência", "Vontade"],
    fixedSkills:["Fortitude", "Luta"],
    proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor", "shields"],

    grantsByLevel: {
      // Fúria: definição (texto/PM) permanece em CLASS_ABILITIES; aqui o catálogo
      // só EMITE o grant da habilidade (mesmo abilityId que a fonte legada).
      1: [{ type: "ability", abilityId: "furia" }],
    },
    pmAttribute: null,
    pmAttributePerLevel: null,
    isCaster: false,
    isDivineCaster: false,
    supplementSource: "Livro Básico",
    completeness: "partial",
  }