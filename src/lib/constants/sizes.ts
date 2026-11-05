// ============================================================
// TAMANHO (T20) — derivado da raça, afeta carga e ataque/Defesa
// ============================================================
//
// O tamanho é um input do personagem (capturado pela auditoria), mas em
// T20 ele é determinado pela raça. Este mapa é a fonte única.

import { classSlug } from "./classAbilities";
import type { Size } from "../../types/index";

export type { Size };

// Modificadores por tamanho (Tormenta20, "Toques Finais"). O tamanho NÃO
// mexe na Defesa, no ataque nem na carga: só em Furtividade e manobras.
//   stealth   → bônus em Furtividade (criatura menor = +).
//   maneuver  → modificador nos testes de manobra de combate (invertido).
export const SIZE_MODIFIER: Record<Size, { stealth: number; maneuver: number }> = {
  "Minúsculo": { stealth: 5,   maneuver: -5 },
  "Pequeno":   { stealth: 2,   maneuver: -2 },
  "Médio":     { stealth: 0,   maneuver: 0 },
  "Grande":    { stealth: -2,  maneuver: 2 },
  "Enorme":    { stealth: -5,  maneuver: 5 },
  "Colossal":  { stealth: -10, maneuver: 10 },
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
