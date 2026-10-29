// ============================================================
// TAMANHO (T20) — derivado da raça, afeta carga e ataque/Defesa
// ============================================================
//
// O tamanho é um input do personagem (capturado pela auditoria), mas em
// T20 ele é determinado pela raça. Este mapa é a fonte única.

import { classSlug } from "./classAbilities";
import type { Size } from "../../types/index";

export type { Size };

// Modificadores por tamanho.
//   defenseAtk  → soma à Defesa e às rolagens de ataque (criatura menor = +).
// Valores de defenseAtk ainda não conferidos contra o livro (ver
// docs/content-gaps.md). A capacidade de carga NÃO depende do tamanho.
export const SIZE_MODIFIER: Record<Size, { defenseAtk: number }> = {
  "Minúsculo": { defenseAtk: 2 },
  "Pequeno":   { defenseAtk: 1 },
  "Médio":     { defenseAtk: 0 },
  "Grande":    { defenseAtk: -1 },
};

// Tamanho por raça (slug). Ausente → Médio (o caso comum).
export const RACE_SIZE: Record<string, Size> = {
  hynne: "Pequeno",
  goblin: "Pequeno",
  // Sílfide é Minúsculo (Asas de Borboleta) — corrigido de "Pequeno".
  silfide: "Minúsculo",
  // Galokk (Heróis de Arton) é Grande de fábrica — confirmado pela própria
  // descrição da habilidade "Meio-Gigante". Sem esta entrada, todo Galokk
  // jogava com Defesa/ataque/carga de tamanho Médio.
  galokk: "Grande",
  // Kliren não tem tamanho reduzido no livro — Médio (padrão); removido daqui
  // (estava listado como "Pequeno" incorretamente).
  // Médio (padrão): humano, anão, elfo, dahllan, lefou, qareen, golem,
  // medusa, osteon, sereia/tritão, suraggel, minotauro, trog, kliren…
};

export function sizeOfRace(raceName: string | undefined): Size {
  if (!raceName) return "Médio";
  return RACE_SIZE[classSlug(raceName)] ?? "Médio";
}
