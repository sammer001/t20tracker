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
//
// Poder da Forja entra pelo mesmo `extraPowers` (id `forja:<uuid>`), mas o
// catálogo dele não está no código: a ficha guarda a cópia da definição em
// `poderesDaForja`. As duas listas andam juntas — tirar o id tira a cópia.

import { getSpellBudget } from "../../lib/constants/spellBudget";
import { ehDaForja } from "../../lib/forja/schemas";
import type { Power } from "../../types/powers";
import type { PoderesDaForja } from "../../types/forja";
import type { CriadorDeFatia } from "./tipos";

export interface FatiaDeMagias {
  knownSpells: string[];
  /** Teto extra de magias conhecidas, vindo de poderes/habilidades. */
  bonusSpellsLimit: number;
  extraSpells: string[];
  extraPowers: string[];
  poderesDaForja: PoderesDaForja;
  toggleSpell: (spellId: string) => void;
  clearSpells: () => void;
  toggleExtraSpell: (spellId: string) => void;
  toggleExtraPower: (powerId: string) => void;
  /**
   * Põe (ou atualiza) um poder da Forja como extra, copiando a definição.
   * Chamar de novo com versão mais nova é o "atualizar" da ficha.
   */
  guardarPoderDaForja: (poder: Power, version: number) => void;
  clearExtras: () => void;
}

export const criarFatiaDeMagias: CriadorDeFatia<FatiaDeMagias> = (set) => ({
  knownSpells: [],
  bonusSpellsLimit: 0,
  extraSpells: [],
  extraPowers: [],
  poderesDaForja: {},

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
      if (state.extraPowers.includes(powerId)) {
        state.extraPowers = state.extraPowers.filter((id) => id !== powerId);
        if (ehDaForja(powerId)) delete state.poderesDaForja[powerId];
        return;
      }
      // Poder da Forja só entra com a cópia (guardarPoderDaForja): um id sem
      // definição seria um extra que não faz nada.
      if (ehDaForja(powerId) && !state.poderesDaForja[powerId]) return;
      state.extraPowers = [...state.extraPowers, powerId];
    }),

  guardarPoderDaForja: (poder, version) =>
    set((state) => {
      if (!ehDaForja(poder.id)) return;
      state.poderesDaForja[poder.id] = { version, def: poder };
      if (!state.extraPowers.includes(poder.id)) {
        state.extraPowers = [...state.extraPowers, poder.id];
      }
    }),

  clearExtras: () =>
    set((state) => {
      state.extraSpells = [];
      state.extraPowers = [];
      state.poderesDaForja = {};
    }),
});
