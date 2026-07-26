// ============================================================
// TORMENTA20 — Índice unificado de magias (arcana + divina)
// ============================================================
// Une SPELLS_ARCANE (spells.ts) e SPELLS_DIVINE (spellsDivine.ts) num único
// lookup por id, com o tipo dos IDs derivado dos catálogos (`as const
// satisfies`) — um spellId que não exista em nenhum dos dois catálogos
// quebra o compile em qualquer call site que use `SpellId`/`getSpell`.

import type { SpellDef } from "./spells";
import { SPELLS, SPELLS_ARCANE, SPELLS_BY_ID } from "./spells";
import { SPELLS_DIVINE } from "./spellsDivine";

export type SpellId = (typeof SPELLS_ARCANE)[number]["id"] | (typeof SPELLS_DIVINE)[number]["id"];

// Reexport do catálogo completo (mesmos valores de spells.ts) — ponto único
// de lookup para quem quer o benefício do `SpellId` tipado.
export { SPELLS, SPELLS_BY_ID };

export function getSpell(id: SpellId): SpellDef {
  return SPELLS_BY_ID[id];
}
