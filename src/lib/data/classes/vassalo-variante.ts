// ============================================================
// VASSALO — variante de Cavaleiro (Heróis de Arton)
// ============================================================
//
// Cavaleiro a serviço de um suserano, com progressão nobiliárquica fixa
// (Pajem → Imperador) em vez do leque aberto de poderes de cavaleiro.
// PV/PM/perícias como o cavaleiro básico (cavaleiro.ts); proficiência de
// armadura pesada é adiada para o 3º nível (Escudeiro Aprendiz), então
// NÃO entra no proficiencyIds inicial.

import type { ClassDef } from "./types";

export const VASSALO_VARIANTE: ClassDef = {
  id: "vassalo",
  name: "Vassalo",
  description:
    "Cavaleiro servo por natureza, vinculado a um suserano nobre, que ascende por uma hierarquia fixa de títulos — de pajem a imperador — ao longo de sua carreira.",

  // "Pontos de Vida. Como o cavaleiro básico." → cavaleiro.ts
  pvBase: 20,
  pvPerLevel: 5,
  // "Pontos de Mana. Como o cavaleiro básico." → cavaleiro.ts
  pmPerLevel: 3,

  // "Perícias. Como o cavaleiro básico." → cavaleiro.ts
  trainedSkillsCount: 2,
  skillList: [
    "Adestramento", "Atletismo", "Cavalgar", "Diplomacia", "Guerra", "Iniciativa",
    "Intimidação", "Nobreza", "Percepção", "Vontade",
  ],
  fixedSkills: ["Fortitude", "Luta"],

  // "Proficiências. Armas marciais e escudos." (explícito — SEM armadura
  // pesada; ela só chega no 3º nível via Escudeiro Aprendiz, ao contrário
  // do cavaleiro básico, que já começa proficiente)
  proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor", "shields"],

  grantsByLevel: {
    1: [
      { type: "ability", abilityId: "vassalo-suserano" },
    ],
  },

  pmAttribute: null,
  pmAttributePerLevel: null,
  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
