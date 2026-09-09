// ============================================================
// DRUIDA — conjurador arcano+divino restrito a escolas (espelho)
// ============================================================

import type { ClassDef } from "./types";
import type { Grant } from "../../../types/grants";
import { ALL_SCHOOLS } from "../../constants/spellSchools";

export const DRUIDA: ClassDef = {
  id: "druida",
  name: "Druida",
  description:
    "Guardião da natureza que canaliza as forças do mundo selvagem. Conjura magias arcanas e divinas de três escolas à sua escolha, usando Sabedoria.",

  pvBase: 12,
  pvPerLevel: 3,
  pmPerLevel: 3,
  pmAttribute: "wis",

  trainedSkillsCount: 4,
  skillList: [
    "Adestramento", "Atletismo", "Iniciativa", "Misticismo",
    "Percepção", "Religião", "Sobrevivência", "Vontade",
  ],
  fixedSkills: ["Sobrevivência", "Vontade"],

  proficiencyIds: ["simple-weapons"],

  grantsByLevel: {
    1: [
      {
        type: "choice",
        choiceId: "druida-escolas",
        pick: 3,
        options: ALL_SCHOOLS.map((school): Grant => ({
          type: "spellAccess",
          // Divinas apenas — o arcano do druida vem por poder, não pela lista.
          traditions: ["divina"],
          schools: [school],
        })),
      },
      { type: "ability", abilityId: "druida-devoto-fiel" }, // paridade com CLASS_ABILITIES (legado)
      { type: "ability", abilityId: "empatia-selvagem" }, // paridade com CLASS_ABILITIES (legado)
    ],
    // Fora do escopo desta fatia: Forma Selvagem e demais habilidades.
  },

  isCaster: true,
  isDivineCaster: true,
  supplementSource: "Livro Básico",
};
