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
    card:     "border-sky-200 bg-sky-50 hover:border-sky-400 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:hover:border-sky-600 dark:hover:bg-sky-900/30",
    selected: "border-sky-500 bg-sky-100 ring-1 ring-sky-300 dark:border-sky-500 dark:bg-sky-900/40 dark:ring-sky-600",
    badge:    "bg-sky-100 border-sky-300 text-sky-700 dark:bg-sky-900/40 dark:border-sky-700 dark:text-sky-300",
    accent:   "text-sky-700 dark:text-sky-300",
  },
  trevas: {
    card:     "border-purple-200 bg-purple-50 hover:border-purple-400 hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-950/40 dark:hover:border-purple-600 dark:hover:bg-purple-900/30",
    selected: "border-purple-500 bg-purple-100 ring-1 ring-purple-300 dark:border-purple-500 dark:bg-purple-900/40 dark:ring-purple-600",
    badge:    "bg-purple-100 border-purple-300 text-purple-700 dark:bg-purple-900/40 dark:border-purple-700 dark:text-purple-300",
    accent:   "text-purple-700 dark:text-purple-300",
  },
  magia: {
    card:     "border-violet-200 bg-violet-50 hover:border-violet-400 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/40 dark:hover:border-violet-600 dark:hover:bg-violet-900/30",
    selected: "border-violet-500 bg-violet-100 ring-1 ring-violet-300 dark:border-violet-500 dark:bg-violet-900/40 dark:ring-violet-600",
    badge:    "bg-violet-100 border-violet-300 text-violet-700 dark:bg-violet-900/40 dark:border-violet-700 dark:text-violet-300",
    accent:   "text-violet-700 dark:text-violet-300",
  },
  natureza: {
    card:     "border-emerald-200 bg-emerald-50 hover:border-emerald-400 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:hover:border-emerald-600 dark:hover:bg-emerald-900/30",
    selected: "border-emerald-500 bg-emerald-100 ring-1 ring-emerald-300 dark:border-emerald-500 dark:bg-emerald-900/40 dark:ring-emerald-600",
    badge:    "bg-emerald-100 border-emerald-300 text-emerald-700 dark:bg-emerald-900/40 dark:border-emerald-700 dark:text-emerald-300",
    accent:   "text-emerald-700 dark:text-emerald-300",
  },
  guerra: {
    card:     "border-red-200 bg-red-50 hover:border-red-400 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:hover:border-red-700 dark:hover:bg-red-900/30",
    selected: "border-red-500 bg-red-100 ring-1 ring-red-300 dark:border-red-600 dark:bg-red-900/40 dark:ring-red-700",
    badge:    "bg-red-100 border-red-300 text-red-700 dark:bg-red-900/40 dark:border-red-700 dark:text-red-300",
    accent:   "text-red-700 dark:text-red-300",
  },
  neutro: {
    card:     "border-amber-200 bg-amber-50 hover:border-amber-400 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:hover:border-amber-600 dark:hover:bg-amber-900/30",
    selected: "border-amber-500 bg-amber-100 ring-1 ring-amber-300 dark:border-amber-500 dark:bg-amber-900/40 dark:ring-amber-600",
    badge:    "bg-amber-100 border-amber-300 text-amber-700 dark:bg-amber-900/40 dark:border-amber-700 dark:text-amber-300",
    accent:   "text-amber-700 dark:text-amber-300",
  },
};
