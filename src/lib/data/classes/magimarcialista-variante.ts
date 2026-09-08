// ============================================================
// MAGIMARCIALISTA — variante de Bardo (Heróis de Arton)
// ============================================================
//
// Bardo que abandona repertório social/musical em favor de fusão total
// entre combate marcial e magia arcana. PV/PM como o bardo básico
// (bardo.ts); perícias e proficiências ajustadas pelo livro.

import type { ClassDef } from "./types";
import type { Grant } from "../../../types/grants";
import { ALL_SCHOOLS } from "../../constants/spellSchools";

export const MAGIMARCIALISTA_VARIANTE: ClassDef = {
  id: "magimarcialista",
  name: "Magimarcialista",
  description:
    "Variante de bardo que funde desde cedo treinamento marcial e magia destrutiva, abrindo mão de repertório de lendas, talento musical e furtividade para se tornar um especialista em combate e conjuração simultâneos.",

  // "Um magimarcialista começa com 16 pontos de vida + Constituição e
  // ganha 4 PV + Constituição por nível." (explícito, difere do bardo básico)
  pvBase: 16,
  pvPerLevel: 4,
  // "Pontos de Mana. Como o bardo básico (veja Tormenta20, p. 43)." → bardo.ts
  pmPerLevel: 3,
  pmAttribute: "cha",
  // Herdado da classe-mãe; não conferido contra Heróis de Arton.
  pmAttributePerLevel: "cha",

  // "Atuação (Car) e Luta (For), mais 6 a sua escolha entre..."
  trainedSkillsCount: 6,
  skillList: [
    "Acrobacia", "Atletismo", "Cavalgar", "Conhecimento", "Diplomacia", "Enganação",
    "Fortitude", "Guerra", "Iniciativa", "Jogatina", "Misticismo", "Reflexos",
  ],
  fixedSkills: ["Atuação", "Luta"],

  // "Proficiências. Como o bardo básico." → bardo.ts
  proficiencyIds: ["simple-weapons"],

  grantsByLevel: {
    1: [
      { type: "ability", abilityId: "magimarcialista-cadencia-marcial" },
      // Magias "como o bardo básico" — mesmo mecanismo de 3 escolas (choice
      // espelhando bardo.ts), já que o livro não altera esse número.
      {
        type: "choice",
        choiceId: "magimarcialista-escolas",
        pick: 3,
        options: ALL_SCHOOLS.map((school): Grant => ({
          type: "spellAccess",
          traditions: ["arcana"],
          schools: [school],
        })),
      },
    ],
  },

  isCaster: true,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
