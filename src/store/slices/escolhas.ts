// ============================================================
// FATIA: ESCOLHAS
// ============================================================
// Duas coisas que parecem uma só e não são:
//
//   classAbilitiesChoices  sub-escolhas de HABILIDADE DE CLASSE (o Caminho do
//                          Arcanista, o foco do Bruxo). Têm ciclo próprio:
//                          rascunho → finalizada, e finalizar dispara efeitos
//                          permanentes.
//   resolvedChoices        o que o jogador escolheu nas pendências do motor
//                          (o poder do nível, a arma da origem). É o que
//                          alimenta deriveCharacter.
//
// A segunda precisa de `syncChoiceItems`: escolher um ITEM numa pendência tem
// que colocá-lo na mochila — resolvedChoices sozinho alimenta o motor de
// grants, não o inventário. É mais uma costura entre fatias, e por isso o
// helper mora na store, que enxerga o estado inteiro.

import type { ClassAbilityChoice, AbilityChoiceData } from "../../lib/constants/classAbilities";
import type { Grant } from "../../types/grants";
import type { CriadorDeFatia } from "./tipos";
import { syncChoiceItems, applyArcanePathEffects } from "../character-store";
import type { CreationItem, EquipSlot } from "../../lib/constants/items";

export interface FatiaDeEscolhas {
  classAbilitiesChoices: Record<string, ClassAbilityChoice>;
  setClassAbilityChoice: (abilityId: string, choiceData: AbilityChoiceData) => void;
  finalizeAbilityChoice: (abilityId: string) => void;
  revertClassAbilities: () => void;
  resolvedChoices: Record<string, Grant[]>;
  resolveChoice: (choiceId: string, grants: Grant[]) => void;
  clearResolvedChoice: (choiceId: string) => void;
}

export const criarFatiaDeEscolhas: CriadorDeFatia<FatiaDeEscolhas> = (set) => ({
  classAbilitiesChoices: {},
  resolvedChoices: {},

  setClassAbilityChoice: (abilityId, choiceData) =>
    set((state) => {
      const existing = state.classAbilitiesChoices[abilityId];
      state.classAbilitiesChoices[abilityId] = {
        data: choiceData,
        // Editar mantém o trancamento atual; na prática a UI só permite
        // editar enquanto a escolha não foi finalizada.
        isFinalized: existing?.isFinalized ?? false,
      };
    }),

  finalizeAbilityChoice: (abilityId) =>
    set((state) => {
      const existing = state.classAbilitiesChoices[abilityId];
      if (!existing || existing.isFinalized) return; // idempotente
      existing.isFinalized = true;

      // Efeitos colaterais permanentes do Caminho do Arcanista.
      if (abilityId === "arcanista-caminho") {
        const data = existing.data;
        if (data && typeof data === "object" && !Array.isArray(data)) {
          applyArcanePathEffects(state, data);
        }
      }
    }),

  revertClassAbilities: () =>
    set((state) => {
      // Fonte única → recompute: zera as sub-escolhas e TODOS os efeitos
      // colaterais injetados, para "Voltar" não deixar lixo de estado.
      state.classAbilitiesChoices = {};
      state.bonusSpellsLimit = 0;
      // Reverter habilidades invalida as regras de acesso que gatearam o
      // grimório — as magias escolhidas sob as escolas antigas caem junto.
      state.knownSpells = [];
      delete state.resolvedChoices["arcanista-caminho"];
      delete state.resolvedChoices["bardo-escolas"];
      delete state.resolvedChoices["druida-escolas"];

      // Remove os itens arcanos injetados (mesmo prefixo da injeção).
      state.creationInventory = state.creationInventory.filter(
        (i) => !i.instanceId.startsWith("arcana-")
      );
      // Desequipa qualquer item arcano que estivesse no paper-doll.
      for (const [slot, item] of Object.entries(state.equippedItems) as [
        EquipSlot,
        CreationItem | undefined
      ][]) {
        if (item && item.instanceId.startsWith("arcana-")) {
          delete state.equippedItems[slot];
          if (slot === "mainHand") state.mainHandGrip = "1H";
        }
      }
    }),

  resolveChoice: (choiceId, grants) =>
    set((state) => {
      state.resolvedChoices[choiceId] = grants;
      syncChoiceItems(state, choiceId, grants);
    }),

  clearResolvedChoice: (choiceId) =>
    set((state) => {
      delete state.resolvedChoices[choiceId];
      syncChoiceItems(state, choiceId, []);
    }),

});
