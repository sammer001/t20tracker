// ============================================================
// DUELISTA (variante de Bucaneiro) — Heróis de Arton
// ============================================================
//
// PV/PM/proficiências herdados do Bucaneiro (src/lib/data/classes/
// bucaneiro.ts). Perícias: o livro pede "Luta OU Pontaria" (escolha
// forçada, igual ao Bucaneiro básico) + Reflexos fixa + 2 livres — o par
// Luta/Pontaria é o skillChoice de 1º nível, como no Bucaneiro básico.

import type { ClassDef } from "./types";

export const DUELISTA_VARIANTE: ClassDef = {
  id: "duelista",
  name: "Duelista",
  description:
    "O mais austero e honrado dos bucaneiros: um esgrimista que troca o mar por salões de baile e ruelas de capitais, sempre pronto para um duelo por uma grande causa. Variante de Bucaneiro focada em combate individual.",

  // PV/PM idênticos ao Bucaneiro básico (src/lib/data/classes/bucaneiro.ts).
  pvBase: 16,
  pvPerLevel: 4,
  // "Pontos de Mana. Como o bucaneiro básico" → 3 PM + Carisma por nível.
  pmPerLevel: 3,
  pmAttribute: "cha",
  pmAttributePerLevel: "cha",

  // Fonte explícita: "Luta (For) ou Pontaria (Des) e Reflexos (Des), mais 2
  // a sua escolha". Reflexos é fixa, Luta-ou-Pontaria é o skillChoice, e
  // sobram DUAS escolhas livres (eram três, porque a escolha forçada estava
  // diluída no pool). Luta e Pontaria seguem na lista: o livro as oferece
  // também entre as opções livres.
  trainedSkillsCount: 2,
  skillList: [
    "Acrobacia", "Atletismo", "Atuação", "Diplomacia", "Fortitude",
    "Iniciativa", "Intimidação", "Luta", "Ofício", "Percepção",
    "Pilotagem", "Pontaria",
  ],
  fixedSkills: ["Reflexos"],

  // Fonte explícita: "Proficiências. Como o bucaneiro básico."
  proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor"],

  grantsByLevel: {
    1: [
      {
        type: "skillChoice",
        choiceId: "duelista-pericia-combate",
        pick: 1,
        options: ["Luta", "Pontaria"],
      },
      { type: "ability", abilityId: "duelo" },
    ],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
