// ============================================================
// TAMANHO (T20) — derivado da raça, afeta carga e ataque/Defesa
// ============================================================
//
// O tamanho é um input do personagem (capturado pela auditoria), mas em
// T20 ele é determinado pela raça. Este mapa é a fonte única.

import { classSlug } from "./classAbilities";

export type Size = "Pequeno" | "Médio" | "Grande";

// Modificadores por tamanho.
//   defenseAtk  → soma à Defesa e às rolagens de ataque (criatura menor = +).
//   loadFactor  → multiplica o limite de carga (menor carrega menos).
// TODO: confirmar os valores exatos do livro (edição-alvo).
export const SIZE_MODIFIER: Record<Size, { defenseAtk: number; loadFactor: number }> = {
  "Pequeno": { defenseAtk: 1,  loadFactor: 0.75 },
  "Médio":   { defenseAtk: 0,  loadFactor: 1 },
  "Grande":  { defenseAtk: -1, loadFactor: 1.5 },
};

// Tamanho por raça (slug). Ausente → Médio (o caso comum).
export const RACE_SIZE: Record<string, Size> = {
  hynne: "Pequeno",
  goblin: "Pequeno",
  kliren: "Pequeno",
  silfide: "Pequeno",
  // Médio (padrão): humano, anão, elfo, dahllan, lefou, qareen, golem,
  // medusa, osteon, sereia, minotauro, trog…
};

export function sizeOfRace(raceName: string | undefined): Size {
  if (!raceName) return "Médio";
  return RACE_SIZE[classSlug(raceName)] ?? "Médio";
}
