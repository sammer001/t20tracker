// ============================================================
// SANTO — variante de Paladino (Heróis de Arton)
// ============================================================
//
// Paladino totalmente devotado, sem livre-arbítrio, cuja Ladainha de
// Combate substitui grande parte do kit social/ofensivo do paladino
// básico por uma aura escalável de +ataque/dano/Defesa.

import type { ClassDef } from "./types";

export const SANTO_VARIANTE: ClassDef = {
  id: "santo",
  name: "Santo",
  description:
    "O mais altruísta dos paladinos, um veículo quase sem vontade própria para os desígnios de seu deus, cuja Ladainha de Combate projeta uma aura de bênçãos escalável sobre si e seus aliados.",

  // "Pontos de Vida. Como o paladino básico." → paladino.ts
  pvBase: 20,
  pvPerLevel: 5,
  // "Pontos de Mana. 4 PM por nível." (explícito, difere do paladino básico)
  pmPerLevel: 4,

  // "Religião (Sab) e Vontade (Sab), mais 2 a sua escolha entre..."
  trainedSkillsCount: 2,
  skillList: [
    "Adestramento", "Atletismo", "Conhecimento", "Cura", "Diplomacia", "Fortitude",
    "Guerra", "Iniciativa", "Intuição", "Luta", "Ofício", "Percepção",
  ],
  fixedSkills: ["Religião", "Vontade"],

  // "Proficiências. Como o paladino básico." → paladino.ts
  proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor", "heavy-armor", "shields"],

  grantsByLevel: {
    1: [
      { type: "ability", abilityId: "santo-ladainha-de-combate" },
    ],
  },

  // Devoto obrigatório como o paladino básico, mas sem grimório/magias.
  pmAttribute: null,
  pmAttributePerLevel: null,
  isCaster: false,
  isDivineCaster: true,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
