// ============================================================
// ERMITÃO (variante de Druida) — Heróis de Arton
// ============================================================
//
// PV é dado explicitamente no texto (idêntico ao Druida básico); PM,
// isCaster/isDivineCaster e pmAttribute herdados do Druida (src/lib/
// data/classes/druida.ts). A escolha de 3 escolas de magia (spellAccess)
// do Druida básico não foi replicada em grantsByLevel nesta fatia — ver
// "known gaps" no relatório da tarefa; isCaster continua true porque a
// classe É conjuradora no livro, mesmo que o grant ainda não esteja aqui.

import type { ClassDef } from "./types";

export const ERMITAO_VARIANTE: ClassDef = {
  id: "ermitao",
  name: "Ermitão",
  description:
    "O mais radical dos druidas: recluso ao extremo, abandona a sociedade para guardar um local selvagem específico — um bosque, uma montanha, um vale — e só sai de seu sítio sagrado quando a natureza está em perigo.",

  // PV: "Um ermitão começa com 12 pontos de vida + Constituição e ganha
  // 3 PV + Constituição por nível" (idêntico ao Druida básico).
  pvBase: 12,
  pvPerLevel: 3,
  // PM/atributo-chave: "Como o druida básico" (src/lib/data/classes/druida.ts).
  pmPerLevel: 3,
  pmAttribute: "wis",
  pmAttributePerLevel: null,

  // Fonte explícita: "Sobrevivência (Sab) e Vontade (Sab), mais 2 a sua
  // escolha" (idêntico ao fixedSkills do Druida básico).
  trainedSkillsCount: 2,
  skillList: [
    "Adestramento", "Atletismo", "Cavalgar", "Conhecimento", "Cura",
    "Fortitude", "Iniciativa", "Intuição", "Luta", "Misticismo",
    "Ofício", "Percepção", "Religião",
  ],
  fixedSkills: ["Sobrevivência", "Vontade"],

  // Fonte explícita: "Proficiências. Nenhuma." (difere do Druida básico,
  // que tem simple-weapons).
  proficiencyIds: [],

  grantsByLevel: {
    1: [{ type: "ability", abilityId: "empatia-selvagem-ermitao" }],
  },

  isCaster: true,
  isDivineCaster: true,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
