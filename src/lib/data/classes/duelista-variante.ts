// ============================================================
// DUELISTA (variante de Bucaneiro) — Heróis de Arton
// ============================================================
//
// PV/PM/proficiências herdados do Bucaneiro (src/lib/data/classes/
// bucaneiro.ts). Perícias: o livro pede "Luta OU Pontaria" (escolha
// forçada, igual ao Bucaneiro básico) + Reflexos fixa + 2 livres; como
// grantsByLevel nesta fatia só carrega a habilidade de 1º nível (ver
// nota no arquivo de relatório), o par Luta/Pontaria foi modelado como
// parte do pool de escolha (skillList) em vez do skillChoice dedicado
// que o Bucaneiro básico usa — ver "known gaps" no relatório da tarefa.

import type { ClassDef } from "./types";

export const DUELISTA_VARIANTE: ClassDef = {
  id: "duelista",
  name: "Duelista",
  description:
    "O mais austero e honrado dos bucaneiros: um esgrimista que troca o mar por salões de baile e ruelas de capitais, sempre pronto para um duelo por uma grande causa. Variante de Bucaneiro focada em combate individual.",

  // PV/PM idênticos ao Bucaneiro básico (src/lib/data/classes/bucaneiro.ts).
  pvBase: 16,
  pvPerLevel: 4,
  pmPerLevel: 3,
  pmAttribute: null,
  // Herdado da classe-mãe; não conferido contra Heróis de Arton.
  pmAttributePerLevel: "cha",

  // Fonte explícita: "Luta (For) ou Pontaria (Des) e Reflexos (Des), mais 2
  // a sua escolha". Reflexos é fixa (igual ao Bucaneiro básico); a escolha
  // forçada Luta-ou-Pontaria foi absorvida no pool de escolha (ver nota
  // acima) — por isso trainedSkillsCount inclui essa 3ª escolha.
  trainedSkillsCount: 3,
  skillList: [
    "Acrobacia", "Atletismo", "Atuação", "Diplomacia", "Fortitude",
    "Iniciativa", "Intimidação", "Luta", "Ofício", "Percepção",
    "Pilotagem", "Pontaria",
  ],
  fixedSkills: ["Reflexos"],

  // Fonte explícita: "Proficiências. Como o bucaneiro básico."
  proficiencyIds: ["martial-weapons"],

  grantsByLevel: {
    1: [{ type: "ability", abilityId: "duelo" }],
  },

  isCaster: false,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
