// ============================================================
// SETEIRO — variante de Caçador (Heróis de Arton)
// ============================================================
//
// Caçador que troca sua ligação com os ermos por especialização total em
// arcos e bestas. PV/PM como o caçador básico (cacador.ts); proficiência
// restrita a armas marciais (sem escudos) e perícia de combate já fixada
// em Pontaria (substitui a escolha "Luta ou Pontaria" do caçador básico).

import type { ClassDef } from "./types";

export const SETEIRO_VARIANTE: ClassDef = {
  id: "seteiro",
  name: "Seteiro",
  description:
    "Franco-atirador que faz do arco seu modo de vida, abrindo mão da ligação do caçador com os ermos para se especializar em eliminar alvos importantes à distância.",

  // "Pontos de Vida. Como o caçador básico." → cacador.ts
  pvBase: 16,
  pvPerLevel: 4,
  // "Pontos de Mana. Como o caçador básico." → cacador.ts
  pmPerLevel: 4,

  // "Pontaria (Des) e Sobrevivência (Sab), mais 6 a sua escolha entre..."
  trainedSkillsCount: 6,
  skillList: [
    "Adestramento", "Atletismo", "Cavalgar", "Cura", "Fortitude", "Furtividade",
    "Iniciativa", "Investigação", "Luta", "Ofício", "Percepção", "Reflexos",
  ],
  fixedSkills: ["Pontaria", "Sobrevivência"],

  // "Proficiências. Armas marciais." (explícito — SEM escudos, ao contrário
  // do caçador básico, que tem martial-weapons + shields)
  proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor"],

  grantsByLevel: {
    1: [
      { type: "ability", abilityId: "seteiro-tiro-de-supressao" },
    ],
  },

  pmAttribute: null,
  pmAttributePerLevel: null,
  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
