import type { RaceDef } from "./types";

export const MOCK_RACES: RaceDef[] = [
  // ── Humano ─────────────────────────────────────────────────
  // Sem variante. +1 em três atributos distintos à escolha.
  {
    id: "humano",
    name: "Humano",
    description:
      "Versáteis e ambiciosos, os humanos são o povo mais numeroso e adaptável de Arton.",
    creatureType: "Humanoide",
    size: "Médio",
    grants: [
      { type: "attributeChoice", choiceId: "race:humano:boost", value: 1, count: 3 },
      { type: "ability", abilityId: "humano-versatil" },
    ],
    supplementSource: "Livro Básico",
  },

  // ── Suraggel ───────────────────────────────────────────────
  // Variante obrigatória: linhagem Aggelus (angelical) ou Sulfure (demoníaca).
  // ATENÇÃO: bônus de atributo são placeholders — verificar Livro Básico T20.
  {
    id: "suraggel",
    name: "Suraggel",
    description:
      "Descendentes de entidades espirituais, os suraggel carregam a marca de sua origem celestial ou infernal.",
    creatureType: "Espírito",
    size: "Médio",
    grants: [
      {
        type: "choice",
        choiceId: "race:suraggel:linhagem",
        pick: 1,
        options: [
          {
            type: "grantBundle",
            label: "Aggelus",
            grants: [
              { type: "attribute", attr: "int", value: 2 },   // placeholder
              { type: "attribute", attr: "cha", value: 1 },   // placeholder
              { type: "sense", sense: "darkvision", range: 9 },
              { type: "ability", abilityId: "suraggel-aggelus" },
            ],
          },
          {
            type: "grantBundle",
            label: "Sulfure",
            grants: [
              { type: "attribute", attr: "str", value: 2 },   // placeholder
              { type: "attribute", attr: "con", value: 1 },   // placeholder
              { type: "ability", abilityId: "suraggel-sulfure" },
            ],
          },
        ],
      },
    ],
    supplementSource: "Livro Básico",
  },

  // ── Qareen ─────────────────────────────────────────────────
  // +2 CHA base (comum). Variante obrigatória: elemento (Fogo/Água/Terra/Ar/Luz/Trevas).
  // ATENÇÃO: spellIds e valor de resistência são placeholders — verificar Livro Básico T20.
  {
    id: "qareen",
    name: "Qareen",
    description:
      "Humanoides imbuídos de energia elemental, os qareen expressam sua herança mística através de uma Tatuagem Mágica.",
    creatureType: "Humanoide",
    size: "Médio",
    grants: [
      { type: "attribute", attr: "cha", value: 2 },
      {
        type: "choice",
        choiceId: "race:qareen:elemento",
        pick: 1,
        options: [
          {
            type: "grantBundle",
            label: "Fogo",
            grants: [
              { type: "resistance", damageType: "fogo", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-fogo" },
            ],
          },
          {
            type: "grantBundle",
            label: "Água",
            grants: [
              { type: "resistance", damageType: "agua", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-agua" },
            ],
          },
          {
            type: "grantBundle",
            label: "Terra",
            grants: [
              { type: "resistance", damageType: "terra", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-terra" },
            ],
          },
          {
            type: "grantBundle",
            label: "Ar",
            grants: [
              { type: "resistance", damageType: "ar", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-ar" },
            ],
          },
          {
            type: "grantBundle",
            label: "Luz",
            grants: [
              { type: "resistance", damageType: "luz", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-luz" },
            ],
          },
          {
            type: "grantBundle",
            label: "Trevas",
            grants: [
              { type: "resistance", damageType: "trevas", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-trevas" },
            ],
          },
        ],
      },
    ],
    supplementSource: "Livro Básico",
  },

  // ── Golem ──────────────────────────────────────────────────
  // Construto. Sem variante. Sem bônus de atributo base.
  {
    id: "golem",
    name: "Golem",
    description:
      "Constructos criados por magia arcana, os golems são seres artificiais dotados de consciência e livre-arbítrio.",
    creatureType: "Construto",
    size: "Médio",
    grants: [
      { type: "ability", abilityId: "golem-imune-mental" },
      { type: "ability", abilityId: "golem-sem-metabolismo" },
      { type: "resistance", damageType: "veneno", value: 999 },
    ],
    supplementSource: "Livro Básico",
  },
];
