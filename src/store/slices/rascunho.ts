// ============================================================
// FATIA: RASCUNHO DE CRIAÇÃO
// ============================================================
// O que existe ANTES de haver personagem: o nome digitado, a raça e a classe
// marcadas no assistente, e os bônus raciais flexíveis (Humano escolhe 3
// atributos livres; Lefou 3, exceto Carisma). O Character só nasce em
// materializeCharacter, ao confirmar a classe.
//
// Trocar raça ou classe no rascunho invalida o que dependia da anterior, e
// isso toca outras fatias (bônus flexíveis, sub-escolhas de classe) — por
// isso as ações chamam as delas via get(), em vez de zerar campos alheios.

import type { AttributeKey } from "../../types/index";
import { buildCharacter, type RaceOption, type ClassOption } from "../../lib/character/buildCharacter";
import type { CriadorDeFatia } from "./tipos";

export interface FatiaDeRascunho {
  draftName: string;
  draftRaceId: string | null;
  draftClassId: string | null;
  setDraftName: (name: string) => void;
  setDraftRace: (raceId: string | null) => void;
  setDraftClass: (classId: string | null) => void;
  materializeCharacter: (race: RaceOption, cls: ClassOption) => void;
  resetToDraft: () => void;

  // Bônus raciais flexíveis (Humano escolhe 3 livres; Lefou 3 exceto CAR)
  flexibleRacialBonuses: AttributeKey[];
  toggleFlexibleBonus: (attr: AttributeKey) => void;
  clearFlexibleBonuses: () => void;
}

export const criarFatiaDeRascunho: CriadorDeFatia<FatiaDeRascunho> = (set, get) => ({
  draftName: "",
  draftRaceId: null,
  draftClassId: null,
  flexibleRacialBonuses: [],

  setDraftName: (name) => set((s) => { s.draftName = name; }),
  setDraftRace: (raceId) => {
    // Trocar de raça no rascunho invalida os bônus raciais flexíveis já
    // escolhidos (ex.: atributos livres do Humano) — mesmo vazamento de
    // setDraftClass, aqui entre restrictedAttrs/flexibleAttrCount de raças
    // distintas. Reselecionar a MESMA raça preserva a escolha.
    if (raceId !== get().draftRaceId) get().clearFlexibleBonuses();
    set((s) => { s.draftRaceId = raceId; });
  },
  setDraftClass: (classId) => {
    // Trocar de classe no rascunho invalida as sub-escolhas de habilidade
    // da classe anterior (e efeitos colaterais delas) — mesmo mecanismo
    // que "Voltar" (resetToDraft) já usa via revertClassAbilities.
    // Reselecionar a MESMA classe não deve destruir trabalho do usuário.
    if (classId !== get().draftClassId) get().revertClassAbilities();
    set((s) => { s.draftClassId = classId; });
  },

  materializeCharacter: (race, cls) =>
    set((s) => {
      s.character = buildCharacter(s.draftName, race, cls);
      s.isPersisted = false;
    }),

  resetToDraft: () => {
    const g = get();
    g.clearDevotion();
    g.clearFlexibleBonuses();
    g.clearTrainedSkills();
    g.revertClassAbilities();
    g.clearSpells();
    g.clearExtras();
    g.setOrigin(null);
    g.clearCreationInventory();
    set((s) => { s.character = null; s.isPersisted = false; });
  },

  toggleFlexibleBonus: (attr) =>
    set((state) => {
      if (!state.character) return;
      const race = state.character.race;
      const current = state.flexibleRacialBonuses;
      const alreadySelected = current.includes(attr);

      if (alreadySelected) {
        state.flexibleRacialBonuses = current.filter((a) => a !== attr);
      } else {
        if (race.restrictedAttrs.includes(attr)) return;
        if (current.length >= race.flexibleAttrCount) return;
        state.flexibleRacialBonuses = [...current, attr];
      }
    }),

  clearFlexibleBonuses: () =>
    set((state) => {
      state.flexibleRacialBonuses = [];
    }),
});
