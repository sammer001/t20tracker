// ============================================================
// PANTEÃO — registro de divindades + tema visual por domínio
// ============================================================
//
// PoC com 3 deuses que exercitam regras diferentes:
//   • Khalmyr — energia positiva, disponível p/ Paladino
//   • Tenebra — energia negativa, restrição diurna
//   • Wynna   — elegibilidade restrita + canalização "escolha"
//
// TODO (drop-in): Allihanna, Arsenal, Azgher, Hyninn, Kallyadranoch,
// Lena, Lin-Wu, Marah, Megalokk, Nimb, Oceano, Sszzaas, Tanna-Toh,
// Thwor, Valkaria, Thyatis, Aharadak…

import type { Divindade, DomainTheme } from "../../../types/devotion";
import { KHALMYR } from "./khalmyr";
import { TENEBRA } from "./tenebra";
import { WYNNA } from "./wynna";

export const DIVINDADES: Divindade[] = [KHALMYR, TENEBRA, WYNNA];

export const DIVINDADE_BY_ID: Record<string, Divindade> = Object.fromEntries(
  DIVINDADES.map((d) => [d.id, d])
);

export function getDivindade(id: string | undefined | null): Divindade | undefined {
  if (!id) return undefined;
  return DIVINDADE_BY_ID[id];
}

// ─── Tema de cor por domínio (strings Tailwind literais) ──────
// Mesmo padrão de SCHOOL_COLORS (spells.ts) — nunca interpolar cores,
// para o scanner JIT do Tailwind detectar as classes.
export interface DomainColorSet {
  card: string;     // card do deus (normal)
  selected: string; // card do deus (selecionado)
  badge: string;    // badge do domínio
  accent: string;   // texto de destaque (nome/realce)
}

export const DOMAIN_COLORS: Record<DomainTheme, DomainColorSet> = {
  justica: {
    card:     "border-sky-200 bg-sky-50 hover:border-sky-400 hover:bg-sky-100",
    selected: "border-sky-500 bg-sky-100 ring-1 ring-sky-300",
    badge:    "bg-sky-100 border-sky-300 text-sky-700",
    accent:   "text-sky-700",
  },
  trevas: {
    card:     "border-purple-200 bg-purple-50 hover:border-purple-400 hover:bg-purple-100",
    selected: "border-purple-500 bg-purple-100 ring-1 ring-purple-300",
    badge:    "bg-purple-100 border-purple-300 text-purple-700",
    accent:   "text-purple-700",
  },
  magia: {
    card:     "border-violet-200 bg-violet-50 hover:border-violet-400 hover:bg-violet-100",
    selected: "border-violet-500 bg-violet-100 ring-1 ring-violet-300",
    badge:    "bg-violet-100 border-violet-300 text-violet-700",
    accent:   "text-violet-700",
  },
  natureza: {
    card:     "border-emerald-200 bg-emerald-50 hover:border-emerald-400 hover:bg-emerald-100",
    selected: "border-emerald-500 bg-emerald-100 ring-1 ring-emerald-300",
    badge:    "bg-emerald-100 border-emerald-300 text-emerald-700",
    accent:   "text-emerald-700",
  },
  guerra: {
    card:     "border-red-200 bg-red-50 hover:border-red-400 hover:bg-red-100",
    selected: "border-red-500 bg-red-100 ring-1 ring-red-300",
    badge:    "bg-red-100 border-red-300 text-red-700",
    accent:   "text-red-700",
  },
  neutro: {
    card:     "border-amber-200 bg-amber-50 hover:border-amber-400 hover:bg-amber-100",
    selected: "border-amber-500 bg-amber-100 ring-1 ring-amber-300",
    badge:    "bg-amber-100 border-amber-300 text-amber-700",
    accent:   "text-amber-700",
  },
};
