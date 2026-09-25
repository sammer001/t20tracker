// ============================================================
// FATIA: DEVOÇÃO
// ============================================================
// O deus do personagem, a energia canalizada, os poderes concedidos escolhidos
// e o estado da obrigação.
//
// `currentPm` mora aqui, e não com os outros vitais, por um motivo de regra:
// violar a obrigação da divindade BLOQUEIA os PM (pmBlocked), e é a devoção que
// manda nesse bloqueio. Separar os dois faria a fatia de vitais precisar
// consultar a de devoção a cada leitura.

import { toCreationItem } from "../../lib/constants/items";
import { getDivindade } from "../../lib/data/divindades";
import { GRANTED_POWER_BY_ID } from "../../lib/data/grantedPowers";
import { makeDevotionContext, resolveGrantedPowerCount, hasHolySymbol } from "../../lib/engine/devotion";
import type { DevotionState, ChosenEnergy } from "../../types/devotion";
import { BEM_DEVOTION_ID, PANTEAO_DEVOTION_ID } from "../../types/devotion";
import type { CriadorDeFatia } from "./tipos";

export interface FatiaDeDevocao {
  devotion: DevotionState | null;
  /** PM atual (play-state). Null = nunca gastou → a ficha mostra cheio. */
  currentPm: number | null;
  setDevotion: (godId: string) => void;
  clearDevotion: () => void;
  // Canalização positiva/negativa — só quando a divindade é "escolha".
  setEnergyChoice: (energy: ChosenEnergy) => void;
  // Alterna um poder concedido (respeita o limite de grantedPowerCount).
  chooseGrantedPower: (powerId: string) => void;
  // Obrigação violada: zera o PM atual e bloqueia até o próximo dia.
  violateObligation: () => void;
  // Recuperação (próximo dia): desbloqueia o PM.
  recoverObligation: () => void;
}

export const criarFatiaDeDevocao: CriadorDeFatia<FatiaDeDevocao> = (set) => ({
  devotion: null,
  currentPm: null,

  setDevotion: (godId) =>
    set((state) => {
      // Trocar de deus reinicia a canalização e os poderes escolhidos.
      state.devotion = { godId, chosenPowers: [] };
      // Sem símbolo sagrado, os poderes concedidos ficam INATIVOS (ver
      // engine/devotion.ts: devotionGrants não emite nada sem ele) — nada
      // garantia esse item, então um devoto podia escolher um poder que
      // nunca funcionaria. Deuses amplos (Bem/Panteão) não concedem poder
      // nenhum, então não precisam do símbolo.
      if (
        godId !== BEM_DEVOTION_ID &&
        godId !== PANTEAO_DEVOTION_ID &&
        !hasHolySymbol(state.creationInventory)
      ) {
        state.creationInventory.push(
          toCreationItem("Símbolo Sagrado", `devotion-${godId}-simbolo-sagrado`)
        );
      }
    }),

  clearDevotion: () =>
    set((state) => {
      state.devotion = null;
    }),

  setEnergyChoice: (energy) =>
    set((state) => {
      if (!state.devotion) return;
      // A imutabilidade ("imutável após definida") é selada na UI via a
      // animação de finalização (isFinalized), espelhando o Caminho do
      // Arcanista — aqui o dado permanece corrigível até confirmar.
      state.devotion.energyChoice = energy;
    }),

  chooseGrantedPower: (powerId) =>
    set((state) => {
      if (!state.devotion || !state.character) return;
      const god = getDivindade(state.devotion.godId);
      if (!god) return;
      // Só poderes da própria divindade são elegíveis.
      if (!god.poderesConcedidos.includes(powerId)) return;

      const current = state.devotion.chosenPowers;
      if (current.includes(powerId)) {
        state.devotion.chosenPowers = current.filter((p) => p !== powerId);
        return;
      }
      // Exclusão descrita em prosa no livro (ex.: Thyatis "Dom da
      // Imortalidade" x "Dom da Ressurreição") — bidirecional, checa os
      // dois lados. Mesmo guard da UI (DevotionSelection), replicado aqui
      // como defesa em profundidade (igual ao limite de escolhas abaixo).
      const incoming = GRANTED_POWER_BY_ID[powerId];
      const excludedByChosen = current.some((chosenId) => {
        const chosen = GRANTED_POWER_BY_ID[chosenId];
        return incoming?.excludes?.includes(chosenId) || chosen?.excludes?.includes(powerId);
      });
      if (excludedByChosen) return;
      // Limite configurável: devoto comum 1; conjurador divino RULESET.
      const ctx = makeDevotionContext(
        state.character.race?.name,
        state.character.classes.map((c) => c.class.name)
      );
      const limit = resolveGrantedPowerCount(ctx, god);
      if (current.length >= limit) return;
      state.devotion.chosenPowers = [...current, powerId];
    }),

  violateObligation: () =>
    set((state) => {
      if (!state.devotion) return;
      // Zera o PM atual e bloqueia (recupera a partir do próximo dia).
      state.devotion.pmBlocked = true;
      state.currentPm = 0;
    }),

  recoverObligation: () =>
    set((state) => {
      if (!state.devotion) return;
      state.devotion.pmBlocked = false;
    }),});
