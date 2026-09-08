// ============================================================
// USURPADOR — variante de Clérigo (Heróis de Arton)
// ============================================================
//
// Herege que rouba magia divina sem devoção. PV/PM como o clérigo básico
// (clerigo.ts), mas usa Carisma no lugar de Sabedoria como atributo-chave
// e NÃO é devoto (isDivineCaster=false, ao contrário do clérigo básico).

import type { ClassDef } from "./types";

export const USURPADOR_VARIANTE: ClassDef = {
  id: "usurpador",
  name: "Usurpador",
  description:
    "Herege que aprendeu a roubar o poder milagroso dos deuses sem devoção, lançando magias divinas de qualquer origem por meio de um teste de Enganação.",

  // "Pontos de Vida. Como o clérigo básico." → clerigo.ts
  pvBase: 16,
  pvPerLevel: 4,
  // "Pontos de Mana. Como o clérigo básico" — 5 PM secos por nível. O Carisma
  // dele entra UMA VEZ no total ("você soma seu Carisma no seu total de PM",
  // em Magias), por grant, e não por nível — daí pmAttributePerLevel null.
  pmPerLevel: 5,
  pmAttribute: "cha",
  pmAttributePerLevel: null,

  // "Enganação (Car) e Vontade (Sab), mais 2 a sua escolha entre..."
  trainedSkillsCount: 2,
  skillList: [
    "Atuação", "Conhecimento", "Cura", "Diplomacia", "Furtividade", "Iniciativa",
    "Intimidação", "Intuição", "Misticismo", "Nobreza", "Ofício", "Percepção",
    "Reflexos", "Religião",
  ],
  fixedSkills: ["Enganação", "Vontade"],

  // "Proficiências. Nenhuma." (explícito — sem nenhuma proficiência,
  // ao contrário do clérigo básico)
  proficiencyIds: ["simple-weapons", "light-armor"],

  grantsByLevel: {
    1: [
      // Acesso à lista divina inteira; a restrição real (Usurpar exige teste
      // de Enganação por magia, sem aprendizado automático) é um refinamento
      // de grants fora do escopo desta passada estrutural.
      { type: "spellAccess", traditions: ["divina"] },
      // "Seu atributo-chave para lançar magias é Carisma e você soma seu
      // Carisma no seu total de PM." Sem o override, a chave divina cairia em
      // Sabedoria (o padrão de tradição), e o Carisma não entraria em lugar
      // nenhum — a classe inteira gira em torno disso.
      { type: "castingAttrOverride", scope: "divina", attr: "cha" },
      { type: "pm", value: { attr: "cha" } },
      { type: "ability", abilityId: "usurpador-usurpar" },
    ],
  },

  // "Você pode lançar magias divinas de 1º círculo. A cada quatro níveis, pode
  // lançar magias de um círculo maior" — mesma escada do clérigo. As magias
  // CONHECIDAS ficam em zero de propósito: "você não começa com nenhuma magia
  // e não aprende magias automaticamente"; quem lança é o Usurpar, que alcança
  // qualquer magia divina do círculo mediante teste de Enganação.
  magias: {
    atributoChave: "cha",
    conhecidasPorNivel: Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [i + 1, 0])
    ),
    circuloMaxPorNivel: { 1: 1, 5: 2, 9: 3, 13: 4, 17: 5 },
  },

  isCaster: true,
  // "Inimigo dos Deuses. [...] Você não pode ter nenhuma devoção." —
  // ao contrário do clérigo básico, o usurpador NÃO é devoto automático.
  isDivineCaster: false,
  supplementSource: "Heróis de Arton",
  completeness: "partial",
};
