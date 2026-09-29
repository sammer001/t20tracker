// Regras da geração de atributos: custos da compra por pontos, rolagem 4d6,
// conversão de escala e o bônus de raça. Puro — sem React.

import { type AttributeKey } from "../../../types/index";

// ─────────────────────────────────────────────────────────────
// ESCALA T20 vs. STORE
//
// O Zustand guarda atributos em escala D&D (10 = médio, +0 mod).
// O sistema de Compra por Pontos do T20 usa escala própria:
//   T20 value   → D&D score   → modificador
//   -1          →  8          →  -1
//    0          → 10          →   0
//    1          → 12          →  +1
//    2          → 14          →  +2
//    3          → 16          →  +3
//    4          → 18          →  +4
// Fórmula de conversão: storeValue = t20Value * 2 + 10
//
// O sistema de Rolagem (4d6) gera valores já em escala D&D (3–18)
// e os salva diretamente — sem conversão.
//
// A entrada MANUAL usa a mesma conversão da compra por pontos (o jogador
// digita o atributo T20), sem orçamento e sem sorteio: é pra quem fechou a
// ficha fora do app — na mesa, num gerador, no papel — e só quer transcrever.
// ─────────────────────────────────────────────────────────────

export const TOTAL_POINTS = 10;

export const MIN_BUY = -1;

export const MAX_BUY = 4;

// Custo incremental para ir de `valor` para `valor + 1` (T20 Jogo do Ano)
export const STEP_COST: Record<number, number> = {
  [-1]: 2, // -1 → 0 custa 2 pts
  [ 0]: 1, //  0 → 1 custa 1 pt
  [ 1]: 1, //  1 → 2 custa 1 pt
  [ 2]: 2, //  2 → 3 custa 2 pts
  [ 3]: 3, //  3 → 4 custa 3 pts
};

// Modificador a partir de um score 3–18 (a rolagem 4d6 gera score; a tabela
// do T20 é a mesma fórmula).
export const dndMod = (score: number): number => Math.floor((score - 10) / 2);

// Atributo final = modificador base + bônus de raça. O bônus de raça é da
// escala do T20 (Anão: Con +2 é +2 no MODIFICADOR), então soma depois de
// converter — somá-lo ao score e converter depois cortava pela metade:
// Anão com Con 0 aparecia +1, e Sab 0 com +1 de raça aparecia +0.
export const modFinal = (modBase: number, bonusDeRaca: number): number => modBase + bonusDeRaca;

// ─── Definição dos atributos ──────────────────────────────
export const ATTRS: { key: AttributeKey; label: string; abbr: string }[] = [
  { key: "str", label: "Força",        abbr: "FOR" },
  { key: "dex", label: "Destreza",     abbr: "DES" },
  { key: "con", label: "Constituição", abbr: "CON" },
  { key: "int", label: "Inteligência", abbr: "INT" },
  { key: "wis", label: "Sabedoria",    abbr: "SAB" },
  { key: "cha", label: "Carisma",      abbr: "CAR" },
];

// ─── Utilitários de rolagem ───────────────────────────────
function roll4d6DropLowest(): number {
  const dice = Array.from({ length: 4 }, () => Math.ceil(Math.random() * 6));
  dice.sort((a, b) => a - b);
  return dice.slice(1).reduce((sum, n) => sum + n, 0);
}

export function generatePool(): number[] {
  return Array.from({ length: 6 }, roll4d6DropLowest).sort((a, b) => b - a);
}

export function rollQuality(v: number): string {
  if (v >= 16) return "Excelente";
  if (v >= 13) return "Bom";
  if (v >= 10) return "Médio";
  if (v >= 8)  return "Regular";
  return "Fraco";
}

export function rollColor(v: number): string {
  if (v >= 16) return "text-ok";
  if (v >= 13) return "text-brand";
  if (v >= 10) return "text-ink";
  if (v >= 8)  return "text-inkSoft";
  return "text-pv";
}

// ─── Tipos ────────────────────────────────────────────────
export type Mode = "buy" | "roll" | "manual";

export type BuyValues  = Record<AttributeKey, number>;

export type Assignment = Record<AttributeKey, number | null>; // índice do pool ou null

export const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "buy",    label: "Compra por Pontos", hint: "Estratégico · Balanceado" },
  { id: "roll",   label: "Rolagem de Dados",  hint: "4d6 descarta o menor" },
  { id: "manual", label: "Inserir Manual",    hint: "Já tenho os valores" },
];

export const INIT_BUY: BuyValues    = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };

export const INIT_ASS: Assignment   = { str: null, dex: null, con: null, int: null, wis: null, cha: null };
