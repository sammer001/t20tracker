// ============================================================
// ERMITÃO (variante de Druida) — Heróis de Arton
// ============================================================
//
// PV é dado explicitamente no texto (e é MENOR que o do Druida básico); PM,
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
  // 3 PV + Constituição por nível". É explícito no livro justamente porque
  // difere do Druida básico, que tem 16/+4.
  pvBase: 12,
  pvPerLevel: 3,
  // PM/atributo-chave: "Como o druida básico" — e o druida tem 4 PM por nível,
  // não 3 (era 3 aqui e no seed, herdado do valor errado que o Druida tinha).
  pmPerLevel: 4,
  pmAttribute: "wis",
  pmAttributePerLevel: null,

  // Fonte explícita: "Sobrevivência (Sab) e Vontade (Sab), mais 2 a sua
  // escolha" — as fixas são as mesmas do Druida, mas ele escolhe 4.
  trainedSkillsCount: 2,
  skillList: [
    "Adestramento", "Atletismo", "Cavalgar", "Conhecimento", "Cura",
    "Fortitude", "Iniciativa", "Intuição", "Luta", "Misticismo",
    "Ofício", "Percepção", "Religião",
  ],
  fixedSkills: ["Sobrevivência", "Vontade"],

  // Fonte explícita: "Proficiências. Nenhuma." (difere do Druida básico,
  // que tem simple-weapons).
  proficiencyIds: ["simple-weapons", "light-armor"],

  grantsByLevel: {
    1: [{ type: "ability", abilityId: "empatia-selvagem-ermitao" }],
  },

  // "Magias. Como o druida básico." — mesma tabela do druida.ts: 2 + ⌊nível/2⌋
  // magias conhecidas, parando no 4º círculo (1º/1, 6º/2, 10º/3, 14º/4).
  magias: {
    atributoChave: "wis",
    conhecidasPorNivel: Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [i + 1, 2 + Math.floor((i + 1) / 2)])
    ),
    circuloMaxPorNivel: { 1: 1, 6: 2, 10: 3, 14: 4 },
  },

  isCaster: true,
  isDivineCaster: true,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
