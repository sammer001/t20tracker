// ============================================================
// FATIA: CARTEIRA (TIBARES)
// ============================================================
// Dinheiro do personagem em tibares (T$). Rolado no passo de equipamento (4d6)
// e ajustado na mochila depois — inteiro, nunca negativo.
//
// Entra na carga a cada 1.000 T$ (ver lib/character/tibares.ts), que é por que
// a carteira não é só um número de exibição.

import { normalizeTibares, rollStartingTibares, type TibaresRoll } from "../../lib/character/tibares";
import type { CriadorDeFatia } from "./tipos";

export interface FatiaDeTibares {
  tibares: number;
  setTibares: (value: number) => void;
  adjustTibares: (delta: number) => void;
  /** Rola T$ 4d6 (dinheiro inicial de 1º nível), grava e devolve os dados. */
  rollTibares: () => TibaresRoll;
}

export const criarFatiaDeTibares: CriadorDeFatia<FatiaDeTibares> = (set) => ({
  tibares: 0,

  setTibares: (value) =>
    set((state) => {
      state.tibares = normalizeTibares(value);
      state.isDirty = true;
    }),

  // Botões +/− da mochila. O piso em 0 vive em normalizeTibares: gastar mais
  // do que se tem zera a bolsa em vez de deixar saldo negativo.
  adjustTibares: (delta) =>
    set((state) => {
      state.tibares = normalizeTibares(state.tibares + delta);
      state.isDirty = true;
    }),

  rollTibares: () => {
    const roll = rollStartingTibares();
    set((state) => {
      state.tibares = roll.total;
      state.isDirty = true;
    });
    return roll;
  },
});
