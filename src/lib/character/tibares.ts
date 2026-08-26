// ============================================================
// TIBARES — dinheiro do personagem (T$)
// ============================================================
// O tibar (T$) é a moeda padrão do Reinado. Duas regras vivem aqui:
//
// 1. Dinheiro inicial: um personagem de 1º nível começa com **T$ 4d6**, além
//    do kit de equipamento (ver lib/data/startingKit.ts). É a "rolagem de
//    tibares" do passo de equipamento.
// 2. Carga: cada 1.000 tibares carregados ocupam 1 espaço de inventário — a
//    regra que o motor aplica em deriveCharacter (character.ts).
//
// Módulo puro (sem React/store) para os dois lados — passo de criação e ficha
// salva — usarem a mesma fórmula e o mesmo arredondamento.

import { rollFormula } from "../dice";

export const STARTING_TIBARES_FORMULA = "4d6";

// 1.000 T$ = 1 espaço.
export const TIBARES_POR_ESPACO = 1000;

export interface TibaresRoll {
  rolls: number[];   // cada d6 individualmente (a UI mostra os dados)
  total: number;     // soma = tibares iniciais
}

export function rollStartingTibares(): TibaresRoll {
  const { rolls, total } = rollFormula(STARTING_TIBARES_FORMULA);
  return { rolls, total };
}

// Espaços ocupados pelo dinheiro carregado (frações de 1.000 não ocupam nada).
export function tibaresSpaces(tibares: number): number {
  return Math.floor(Math.max(0, tibares) / TIBARES_POR_ESPACO);
}

// Saldo normalizado: inteiro, nunca negativo. Usado por toda escrita na store
// (rolagem, botões de +/− da mochila, hidratação de dado antigo do banco).
export function normalizeTibares(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

// "1234" → "1.234" (separador de milhar do pt-BR, sem casas decimais).
export function formatTibares(tibares: number): string {
  return tibares.toLocaleString("pt-BR");
}
