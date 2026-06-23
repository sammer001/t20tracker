// ============================================================
// BARDO — conjurador arcano restrito a escolas (espelho do live)
// ============================================================
//
// O nó 'choice' espelha a fonte viva (CLASS_ABILITIES "bardo-escolas" →
// classGrants). choiceId IDÊNTICO — a resolução em resolvedChoices vale
// para os dois caminhos. Números espelhados do seed (prisma/seed.ts).

import type { ClassDef } from "./types";
import type { Grant } from "../../../types/grants";
import { ALL_SCHOOLS } from "../../constants/spells";

export const BARDO: ClassDef = {
  id: "bardo",
  name: "Bardo",
  description:
    "Artista e aventureiro, o bardo usa música e palavras para inspirar aliados e confundir inimigos. Conjura magias arcanas de três escolas à sua escolha, usando Carisma.",

  pvBase: 12,
  pvPerLevel: 3,
  pmPerLevel: 3,
  pmAttribute: "cha",

  trainedSkillsCount: 6,
  skillList: [
    "Acrobacia", "Atletismo", "Atuação", "Diplomacia", "Enganação", "Iniciativa",
    "Investigação", "Jogatina", "Misticismo", "Nobreza", "Percepção", "Religião",
  ],
  fixedSkills: ["Atuação"],

  proficiencyIds: ["simple-weapons"],

  grantsByLevel: {
    1: [
      {
        type: "choice",
        choiceId: "bardo-escolas",
        pick: 3,
        options: ALL_SCHOOLS.map((school): Grant => ({
          type: "spellAccess",
          traditions: ["arcana"],
          schools: [school],
        })),
      },
    ],
    // Fora do escopo desta fatia: Inspiração de Bardo e demais habilidades.
  },

  isCaster: true,
  isDivineCaster: false,
  supplementSource: "Livro Básico",
};
