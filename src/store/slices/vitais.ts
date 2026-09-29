// ============================================================
// FATIA: VITAIS (PV e PM em jogo)
// ============================================================
// Dois tipos de escrita, e a diferença importa:
//
//   updateHp / updatePm    o JOGADOR mexeu (dano, cura, gasto): marca isDirty.
//   syncMaxPv / syncMaxPm  a ficha espelha o teto que o MOTOR calculou nas
//                          colunas max_hp/max_pm (a sala lê de lá sem rodar o
//                          motor de cada jogador). Não é edição: não marca
//                          isDirty. Os dois reclampam o valor atual quando o
//                          teto cai — por nível, atributo, item ou poder.
//
// Nenhuma ação aqui CALCULA teto: o máximo sempre chega de fora, do motor.
// `currentPm` mora na fatia de devoção (a obrigação violada zera o PM), mas é
// escrito daqui.

import { clampPv } from "../../lib/engine/morte";
import type { CriadorDeFatia } from "./tipos";

export interface FatiaDeVitais {
  // PV atual (play-state): clamp no limiar de morte..max. `max` vem do MOTOR
  // (derived.maxPv) pela ficha — mesma disciplina de updatePm. Sem ele, cai no
  // maxHp já sincronizado por syncMaxPv.
  updateHp: (currentHp: number, max?: number) => void;
  // Espelha o PV máximo do motor no personagem (coluna maxHp, usada pela
  // listagem e pelo save). Idempotente.
  syncMaxPv: (maxPv: number) => void;
  // Espelha o PM máximo do motor no personagem (coluna maxPm), pela mesma
  // razão do syncMaxPv: a SALA precisa do teto de PM sem rodar o motor de
  // cada jogador, e quem sabe calcular é a ficha.
  syncMaxPm: (maxPm: number) => void;
  // PM atual (play-state): clamp 0..max. `max` vem do motor pela ficha,
  // mantendo o cálculo de PM numa fonte única, não duplicado aqui.
  updatePm: (value: number, max: number) => void;
}

export const criarFatiaDeVitais: CriadorDeFatia<FatiaDeVitais> = (set) => ({
  // O teto é o do MOTOR (deriveCharacter → maxPv): PV base da classe +
  // pvPorNível × (nível−1) + Constituição final + PV de grants (raça,
  // poderes). A conta ad-hoc que existia aqui (initialHp + mod de CON)
  // ignorava o nível e os grants, então a barra mostrava 27 e a cura
  // parava em 22 — teto de nível 1 num personagem de nível 2.
  updateHp: (currentHp, max) =>
    set((state) => {
      if (!state.character) return;
      const trueMax = max ?? state.character.maxHp;
      if (max !== undefined) state.character.maxHp = max;
      // Piso é o limiar de MORTE (−10 ou −metade dos PV, o mais negativo),
      // não −máximo: −max dava o dobro da folga certa num personagem de 30 PV.
      state.character.currentHp = clampPv(currentHp, trueMax);
      state.isDirty = true;
    }),

  syncMaxPv: (maxPv) =>
    set((state) => {
      if (!state.character || maxPv <= 0) return;
      const clampedHp = clampPv(state.character.currentHp, maxPv);
      if (state.character.maxHp === maxPv && state.character.currentHp === clampedHp) return;
      state.character.maxHp = maxPv;
      state.character.currentHp = clampedHp;
    }),

  syncMaxPm: (maxPm) =>
    set((state) => {
      if (!state.character || maxPm < 0) return;
      // Reclampa o PM atual como syncMaxPv faz com o PV. null ("nunca gastou"
      // → ficha mostra cheio) continua null.
      const pm = state.currentPm === null ? null : Math.min(state.currentPm, maxPm);
      if (state.character.maxPm === maxPm && state.currentPm === pm) return;
      state.character.maxPm = maxPm;
      state.currentPm = pm;
      if (pm !== null) state.character.currentPm = pm;
    }),

  updatePm: (value, max) =>
    set((state) => {
      const ceiling = Math.max(0, max);
      const clamped = Math.max(0, Math.min(value, ceiling));
      state.currentPm = clamped;
      // Espelha no personagem: é ele que o save serializa. Sem isto o PM
      // marcava a ficha como suja e mesmo assim se perdia ao recarregar.
      if (state.character) {
        state.character.currentPm = clamped;
        state.character.maxPm = ceiling;
      }
      state.isDirty = true;
    }),
});
