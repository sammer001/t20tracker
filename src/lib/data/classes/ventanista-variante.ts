// ============================================================
// VENTANISTA — variante de Ladino (Heróis de Arton)
// ============================================================
//
// Ladino silencioso e galante que troca combate por sutileza, ganhando
// conjuração arcana limitada (Encantamento/Ilusão) via Truques do Ofício
// — "magia simulada" com atributo-chave Inteligência. PV/PM/perícias
// fixas/proficiências como o ladino básico (ladino.ts).

import type { ClassDef } from "./types";

export const VENTANISTA_VARIANTE: ClassDef = {
  id: "ventanista",
  name: "Ventanista",
  description:
    "O mais silencioso e galante dos ladinos, que despreza a força física em favor de passos leves, mãos rápidas e uma capacidade de enganar tão afiada que simula magias de Encantamento e Ilusão.",

  // "Pontos de Vida. Como o ladino básico." → ladino.ts
  pvBase: 12,
  pvPerLevel: 3,
  // "Pontos de Mana. Como o ladino básico" (4 + Int), "+Car por Charme"
  pmPerLevel: 4,
  // "Truques do Ofício [...] Seu atributo-chave para lançar magias é
  // Inteligência." — ao contrário do ladino básico, que não conjura.
  pmAttribute: "int",
  pmAttributePerLevel: null,

  // "Ladinagem (Des) e Reflexos (Des), mais 8 a sua escolha entre..."
  trainedSkillsCount: 8,
  skillList: [
    "Acrobacia", "Atletismo", "Atuação", "Cavalgar", "Conhecimento", "Diplomacia",
    "Enganação", "Furtividade", "Iniciativa", "Intimidação", "Intuição",
    "Investigação", "Jogatina", "Nobreza", "Ofício", "Percepção", "Pilotagem",
  ],
  fixedSkills: ["Ladinagem", "Reflexos"],

  // "Proficiências. Como o ladino básico." → ladino.ts
  proficiencyIds: ["simple-weapons", "light-armor"],

  grantsByLevel: {
    1: [
      // "Truques do Ofício": magias arcanas de 1º círculo, apenas de
      // Encantamento e Ilusão.
      { type: "spellAccess", traditions: ["arcana"], schools: ["Encantamento", "Ilusão"] },
      { type: "ability", abilityId: "ventanista-truques-do-oficio" },
      // "Charme. Você soma seu Carisma em seu total de PM." — uma vez, no
      // total, igual ao Abençoado do paladino (por isso é grant, e não
      // pmAttributePerLevel).
      { type: "pm", value: { attr: "cha" } },
    ],
  },

  // "Você começa com duas magias de 1º círculo. A cada nível par (2º, 4º etc.),
  // aprende uma magia de qualquer círculo que possa lançar" → 2 + ⌊nível/2⌋.
  // Círculos: 1º/1, 6º/2, 10º/3, 14º/4 (para no 4º, como o bardo e o druida).
  magias: {
    atributoChave: "int",
    conhecidasPorNivel: Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [i + 1, 2 + Math.floor((i + 1) / 2)])
    ),
    circuloMaxPorNivel: { 1: 1, 6: 2, 10: 3, 14: 4 },
  },

  isCaster: true,
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
