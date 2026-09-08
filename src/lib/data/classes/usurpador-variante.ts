// ============================================================
// USURPADOR — variante de Clérigo (Heróis de Arton)
// ============================================================
//
// Herege que rouba magia divina sem devoção. PV/PM como o clérigo básico
// (clerigo.ts), mas usa Carisma no lugar de Sabedoria como atributo-chave
// e NÃO é devoto (isDivineCaster=false, ao contrário do clérigo básico).

import type { ClassDef } from "./types";

export const USURPADOR_VARIANTE: ClassDef = {
  id: "usurpador",
  name: "Usurpador",
  description:
    "Herege que aprendeu a roubar o poder milagroso dos deuses sem devoção, lançando magias divinas de qualquer origem por meio de um teste de Enganação.",

  // "Pontos de Vida. Como o clérigo básico." → clerigo.ts
  pvBase: 16,
  pvPerLevel: 4,
  // "Pontos de Mana. Como o clérigo básico" (5 + Sab), "mas usa Car"
  pmPerLevel: 5,
  pmAttribute: "cha",
  pmAttributePerLevel: null,

  // "Enganação (Car) e Vontade (Sab), mais 2 a sua escolha entre..."
  trainedSkillsCount: 2,
  skillList: [
    "Atuação", "Conhecimento", "Cura", "Diplomacia", "Furtividade", "Iniciativa",
    "Intimidação", "Intuição", "Misticismo", "Nobreza", "Ofício", "Percepção",
    "Reflexos", "Religião",
  ],
  fixedSkills: ["Enganação", "Vontade"],

  // "Proficiências. Nenhuma." (explícito — sem nenhuma proficiência,
  // ao contrário do clérigo básico)
  proficiencyIds: [],

  grantsByLevel: {
    1: [
      // Acesso à lista divina inteira; a restrição real (Usurpar exige teste
      // de Enganação por magia, sem aprendizado automático) é um refinamento
      // de grants fora do escopo desta passada estrutural.
      { type: "spellAccess", traditions: ["divina"] },
      { type: "ability", abilityId: "usurpador-usurpar" },
    ],
  },

  isCaster: true,
  // "Inimigo dos Deuses. [...] Você não pode ter nenhuma devoção." —
  // ao contrário do clérigo básico, o usurpador NÃO é devoto automático.
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
