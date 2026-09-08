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

  // 16 PV + 4 por nível, 4 PM por nível (o seed já tinha; aqui estava com os
  // números de uma classe de d8 fraca — 12/+3/3).
  pvBase: 16,
  pvPerLevel: 4,
  pmPerLevel: 4,
  pmAttribute: "wis",
  pmAttributePerLevel: null,

  trainedSkillsCount: 4,
  // Lista do livro (04-classes/08-druida.md): treze perícias. A anterior tinha
  // oito, duas delas já treinadas de graça.
  skillList: [
    "Adestramento", "Atletismo", "Cavalgar", "Conhecimento", "Cura",
    "Fortitude", "Iniciativa", "Intuição", "Luta", "Misticismo", "Ofício",
    "Percepção", "Religião",
  ],
  fixedSkills: ["Sobrevivência", "Vontade"],

  proficiencyIds: ["simple-weapons", "light-armor", "shields"],

  grantsByLevel: {
    1: [
      {
        type: "choice",
        choiceId: "druida-escolas",
        pick: 3,
        options: ALL_SCHOOLS.map((school): Grant => ({
          type: "spellAccess",
          traditions: ["arcana", "divina"],
          schools: [school],
        })),
      },
      { type: "ability", abilityId: "druida-devoto-fiel" }, // paridade com CLASS_ABILITIES (legado)
      { type: "ability", abilityId: "empatia-selvagem" }, // paridade com CLASS_ABILITIES (legado)
    ],
    // Fora do escopo desta fatia: Forma Selvagem e demais habilidades.
  },

  // Progressão de magias (04-classes/08-druida.md): começa com 2 magias de 1º
  // círculo e aprende uma a cada nível PAR — no nível L, 2 + ⌊L/2⌋. Como o
  // bardo, para no 4º círculo: 1º/1, 6º/2, 10º/3, 14º/4.
  magias: {
    atributoChave: "wis",
    conhecidasPorNivel: Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [i + 1, 2 + Math.floor((i + 1) / 2)])
    ),
    circuloMaxPorNivel: { 1: 1, 6: 2, 10: 3, 14: 4 },
  },

  isCaster: true,
  isDivineCaster: true,
  supplementSource: "Livro Básico",
};
