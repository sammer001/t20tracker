// ============================================================
// BARDO — conjurador arcano restrito a escolas (espelho do live)
// ============================================================
//
// O nó 'choice' espelha a fonte viva (CLASS_ABILITIES "bardo-escolas" →
// classGrants). choiceId IDÊNTICO — a resolução em resolvedChoices vale
// para os dois caminhos. Números espelhados do seed (prisma/seed.ts).

import type { ClassDef } from "./types";
import type { Grant } from "../../../types/grants";
import { ALL_SCHOOLS } from "../../constants/spellSchools";

export const BARDO: ClassDef = {
  id: "bardo",
  name: "Bardo",
  description:
    "Artista e aventureiro, o bardo usa música e palavras para inspirar aliados e confundir inimigos. Conjura magias arcanas de três escolas à sua escolha, usando Carisma.",

  pvBase: 12,
  pvPerLevel: 3,
  // 4 PM por nível (o seed do Prisma, que é quem alimenta a ficha, já tinha 4;
  // aqui estava 3 — e é ESTE número que a página /regras mostra ao jogador).
  pmPerLevel: 4,
  pmAttribute: "cha",
  pmAttributePerLevel: "cha",

  trainedSkillsCount: 6,
  // Lista do livro (04-classes/03-bardo.md). A anterior inventava Atletismo e
  // Religião e omitia sete perícias que o bardo escolhe de verdade.
  skillList: [
    "Acrobacia", "Cavalgar", "Conhecimento", "Diplomacia", "Enganação",
    "Furtividade", "Iniciativa", "Intuição", "Investigação", "Jogatina",
    "Ladinagem", "Luta", "Misticismo", "Nobreza", "Percepção", "Pontaria",
    "Vontade",
  ],
  fixedSkills: ["Atuação", "Reflexos"],

  proficiencyIds: ["simple-weapons", "martial-weapons", "light-armor"],

  grantsByLevel: {
    1: [
      { type: "ability", abilityId: "inspiracao-bardo" },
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
  },

  // Progressão de magias (04-classes/03-bardo.md): começa com 2 magias de 1º
  // círculo e aprende uma nova a cada nível PAR — no nível L, 2 + ⌊L/2⌋.
  // Círculos: 1º/1, 2º/6, 3º/10, 4º/14 — o bardo para no 4º, não chega ao 5º.
  magias: {
    atributoChave: "cha",
    conhecidasPorNivel: Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [i + 1, 2 + Math.floor((i + 1) / 2)])
    ),
    circuloMaxPorNivel: { 1: 1, 6: 2, 10: 3, 14: 4 },
  },

  isCaster: true,
  isDivineCaster: false,
  supplementSource: "Livro Básico",
};
