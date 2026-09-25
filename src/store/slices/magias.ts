// ============================================================
// FATIA: MAGIAS CONHECIDAS E EXTRAS DO MESTRE
// ============================================================
// Duas origens, com orçamentos diferentes, e por isso duas listas:
//
//   knownSpells   as que o personagem escolheu, limitadas pelo orçamento da
//                 classe mais `bonusSpellsLimit` (o que poderes e habilidades
//                 somam ao teto).
//   extraSpells   as que o MESTRE concedeu fora dos limites da ficha — a magia
//   extraPowers   de assinatura, o poder de recompensa. Não gastam orçamento
//                 nenhum, e é justamente por isso que não podem morar na mesma
//                 lista: somá-las a knownSpells faria o teto ser respeitado
//                 contra algo que o teto não governa.
//
// As duas chegam ao motor pelo mesmo contrato de grants (ver extrasGrants em
// lib/engine/character.ts), então a diferença é de ORÇAMENTO, não de efeito.

import { getSpellBudget } from "../../lib/constants/spellBudget";
import type { CriadorDeFatia } from "./tipos";

export interface FatiaDeMagias {
  knownSpells: string[];
  /** Teto extra de magias conhecidas, vindo de poderes/habilidades. */
  bonusSpellsLimit: number;
  extraSpells: string[];
  extraPowers: string[];
  toggleSpell: (spellId: string) => void;
  clearSpells: () => void;
  toggleExtraSpell: (spellId: string) => void;
  toggleExtraPower: (powerId: string) => void;
  clearExtras: () => void;
}

export const criarFatiaDeMagias: CriadorDeFatia<FatiaDeMagias> = (set) => ({
  knownSpells: [],
  bonusSpellsLimit: 0,
  extraSpells: [],
  extraPowers: [],

  toggleSpell: (spellId) =>
    set((state) => {
      if (!state.character) return;
      const primaryClass = state.character.classes[0]?.class;
      if (!primaryClass) return;
      const budget = getSpellBudget(primaryClass.name) + state.bonusSpellsLimit;
      const isKnown = state.knownSpells.includes(spellId);
      if (isKnown) {
        state.knownSpells = state.knownSpells.filter((id) => id !== spellId);
      } else {
        if (state.knownSpells.length >= budget) return;
        state.knownSpells = [...state.knownSpells, spellId];
      }
    }),

  clearSpells: () =>
    set((state) => {
      state.knownSpells = [];
    }),

  // Extras não têm orçamento nem pré-requisito: quem valida é o mestre que
  // concedeu. A única regra aqui é não duplicar o que a ficha já tem por
  // outra via (a magia já conhecida da classe, o poder já escolhido) —
  // marcar de novo como extra só faria a mesma linha aparecer duas vezes.
  toggleExtraSpell: (spellId) =>
    set((state) => {
      state.extraSpells = state.extraSpells.includes(spellId)
        ? state.extraSpells.filter((id) => id !== spellId)
        : [...state.extraSpells, spellId];
    }),

  toggleExtraPower: (powerId) =>
    set((state) => {
      state.extraPowers = state.extraPowers.includes(powerId)
        ? state.extraPowers.filter((id) => id !== powerId)
        : [...state.extraPowers, powerId];
    }),

  clearExtras: () =>
    set((state) => {
      state.extraSpells = [];
      state.extraPowers = [];
    }),
});
