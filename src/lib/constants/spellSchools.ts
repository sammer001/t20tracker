// ============================================================
// ESCOLAS DE MAGIA — a lista, sem o catálogo
// ============================================================
//
// Oito strings. Moravam dentro de spells.ts, junto das ~270 KB do catálogo de
// magias (arcanas + divinas), e três definições de classe importavam `ALL_SCHOOLS`
// de lá só para dizer de quais escolas o Bardo escolhe.
//
// O efeito era desproporcional: `data/classes/index.ts` reexporta todas as
// classes, então quem tocasse QUALQUER classe puxava o catálogo inteiro de
// magias junto — e as páginas de regras (/regras/classes, /regras/racas), que
// só listam nome e descrição de classe, baixavam 271 KB de magia para nada.
//
// Uma constante pequena não deve morar no arquivo grande que por acaso a usa.
// `spells.ts` reexporta daqui, então nada quebra para quem já importava de lá.

export type SpellSchool =
  | "Abjuração"
  | "Adivinhação"
  | "Convocação"
  | "Encantamento"
  | "Evocação"
  | "Ilusão"
  | "Necromancia"
  | "Transmutação";

export const ALL_SCHOOLS: SpellSchool[] = [
  "Abjuração",
  "Adivinhação",
  "Convocação",
  "Encantamento",
  "Evocação",
  "Ilusão",
  "Necromancia",
  "Transmutação",
];
