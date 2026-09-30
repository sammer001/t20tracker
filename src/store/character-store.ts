// ============================================================
// CHARACTER STORE — Zustand
// ============================================================
// Um objeto de estado só, montado a partir de fatias por domínio (./slices).
// Aqui ficam a composição, o NÚCLEO — o personagem em si e o ciclo de vida
// dele (criar, carregar do banco, limpar) — e os seletores.
//
// As fatias não são isoladas (ver slices/tipos.ts): uma ação legitimamente
// toca campos de outra. O que elas dão é um lugar certo para cada coisa.

import { useMemo } from "react";
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import type { AttributeKey, Character, God } from "../types/index";
import type { Grant } from "../types/grants";
import { CAMPO_BASE, VALOR_BASE_MAX, VALOR_BASE_MIN } from "../lib/character/atributosSchema";
import {
  criacaoVazia,
  resolveCreationState,
  serializeCreationState,
  type CreationStateBlob,
  type CreationStateSource,
} from "../lib/character/creationState";
import { criarFatiaDeTibares, type FatiaDeTibares } from "./slices/tibares";
import { criarFatiaDePericias, type FatiaDePericias } from "./slices/pericias";
import { criarFatiaDeMagias, type FatiaDeMagias } from "./slices/magias";
import { criarFatiaDeDevocao, type FatiaDeDevocao } from "./slices/devocao";
import { criarFatiaDeInventario, type FatiaDeInventario } from "./slices/inventario";
import { criarFatiaDeOrigem, type FatiaDeOrigem } from "./slices/origem";
import { criarFatiaDeEscolhas, type FatiaDeEscolhas } from "./slices/escolhas";
import { criarFatiaDeRascunho, type FatiaDeRascunho } from "./slices/rascunho";
import { criarFatiaDeVitais, type FatiaDeVitais } from "./slices/vitais";

// Cada campo é declarado UMA vez, na fatia dona dele. Esta interface já
// repetiu 34 campos das fatias (idênticos, conferidos um a um) — duas
// declarações do mesmo campo que podiam divergir em silêncio.
export interface CharacterState
  extends FatiaDeTibares,
    FatiaDePericias,
    FatiaDeMagias,
    FatiaDeDevocao,
    FatiaDeInventario,
    FatiaDeOrigem,
    FatiaDeEscolhas,
    FatiaDeRascunho,
    FatiaDeVitais {
  character: Character | null;
  isDirty: boolean;
  isSaving: boolean;
  // true = a ficha veio do banco (tem linha em `characters`), então escolhas
  // feitas DEPOIS da criação (poder de nível, item de origem) precisam ser
  // persistidas na hora — durante a criação isso é false e quem salva é o
  // SaveCharacterButton, no fim do wizard.
  isPersisted: boolean;

  setCharacter: (character: Character) => void;
  // Repopula a store inteira a partir de um personagem salvo no banco —
  // setCharacter zera a fatia de criação (origem/devoção/inventário/etc.)
  // de propósito para a nova classe do wizard; aqui é o oposto: reconstitui
  // exatamente o que foi persistido. Ver lib/character/creationState.ts.
  hydrateFromDb: (character: Character, resolvedChoices: Record<string, Grant[]>, creationState: CreationStateBlob) => void;
  // Passa a apontar para a linha recém-criada em `characters`: "salvar como
  // nova ficha" duplica o build, e daí em diante é a CÓPIA que está no banco
  // (é ela que o autosave de escolhas/tibares/reskin tem que PATCHear, não o
  // original).
  markPersisted: (id: string) => void;
  clearCharacter: () => void;
  updateLevel: (level: number) => void;
  updateBaseAttribute: (attr: AttributeKey, value: number) => void;
  updateGod: (god: God | undefined) => void;

  // Habilidades ATIVAS ligadas (Golpe Divino, etc.). Efêmero: é estado de
  // jogo, não de ficha — não é persistido, some ao recarregar.
  activeToggles: string[];
  toggleAbility: (abilityId: string) => void;
}

// ─── O estado "de criação", num lugar só ─────────────────────
// setCharacter, clearCharacter e hydrateFromDb escreviam a MESMA lista de
// dezessete campos, duas vezes zerando e uma vez a partir do banco. Um campo
// novo precisava ser lembrado nos três; esquecer no hydrate era perder dado
// salvo, esquecer no reset era vazar a ficha anterior na próxima.
//
// Agora os três passam por aqui, e "zerar" é aplicar o creationState VAZIO —
// a mesma forma que o banco guarda, então o que se persiste e o que se zera
// não têm como sair de sincronia.
function aplicarEstadoDeCriacao(
  state: CharacterState,
  blob: CreationStateBlob,
  resolvedChoices: Record<string, Grant[]>,
  currentPm: number | null
) {
  const resolved = resolveCreationState(blob);
  state.flexibleRacialBonuses = [];
  state.vehicleStorage = {};
  state.classTrainedSkills = resolved.classTrainedSkills;
  state.intTrainedSkills = resolved.intTrainedSkills;
  state.creationInventory = resolved.creationInventory;
  state.tibares = resolved.tibares;
  state.equippedItems = resolved.equippedItems;
  state.origin = resolved.origin;
  state.knownSpells = resolved.knownSpells;
  state.extraSpells = resolved.extraSpells;
  state.extraPowers = resolved.extraPowers;
  state.poderesDaForja = resolved.poderesDaForja;
  // Trocar de classe invalida todas as sub-escolhas de habilidades e qualquer
  // efeito colateral derivado delas (ex.: bônus de magia do Mago).
  state.classAbilitiesChoices = resolved.classAbilitiesChoices;
  state.bonusSpellsLimit = resolved.bonusSpellsLimit;
  state.mainHandGrip = resolved.mainHandGrip;
  // resolved.devotion já carrega o godId (real ou "bem"/"panteao") — não
  // depende de character.god, que fica null pras devoções sem deus específico
  // (sem linha em `gods` pra apontar via FK).
  state.devotion = resolved.devotion;
  state.resolvedChoices = resolvedChoices;
  // Play-state de PM (null = nunca gastou → ficha mostra cheio).
  state.currentPm = currentPm;
}

export const useCharacterStore = create<CharacterState>()(
  // As fatias recebem o mesmo (set, get, store) e cada uma devolve a parte que
  // é dela; o núcleo vem depois, com o mesmo `set`.
  immer((...a) => {
    const [set] = a;
    return {
      ...criarFatiaDeTibares(...a),
      ...criarFatiaDePericias(...a),
      ...criarFatiaDeMagias(...a),
      ...criarFatiaDeDevocao(...a),
      ...criarFatiaDeInventario(...a),
      ...criarFatiaDeOrigem(...a),
      ...criarFatiaDeEscolhas(...a),
      ...criarFatiaDeRascunho(...a),
      ...criarFatiaDeVitais(...a),

      character: null,
      isDirty: false,
      isSaving: false,
      isPersisted: false,
      activeToggles: [],

      setCharacter: (character) =>
        set((state) => {
          state.character = character;
          state.isPersisted = false;
          state.isDirty = false;
          aplicarEstadoDeCriacao(state, criacaoVazia(), {}, null);
        }),

      markPersisted: (id) =>
        set((state) => {
          if (state.character) state.character.id = id;
          state.isPersisted = true;
        }),

      hydrateFromDb: (character, resolvedChoices, creationState) =>
        set((state) => {
          state.character = character;
          state.isDirty = false;
          state.isPersisted = true;
          aplicarEstadoDeCriacao(state, creationState, resolvedChoices, character.currentPm ?? null);
        }),

      clearCharacter: () =>
        set((state) => {
          state.character = null;
          state.isPersisted = false;
          state.isDirty = false;
          aplicarEstadoDeCriacao(state, criacaoVazia(), {}, null);
        }),

      updateLevel: (level) =>
        set((state) => {
          if (!state.character) return;
          const clamped = Math.max(1, Math.min(20, level));
          state.character.level = clamped;
          // ponytail: multiclasse ainda não existe na UI — nível do personagem
          // e nível da classe primária sobem juntos (classes[1+] não tocadas).
          if (state.character.classes[0]) {
            state.character.classes[0].classLevel = clamped;
          }
          // PV e PM máximos NÃO são recalculados aqui: quem manda é o motor. A
          // ficha reflete o novo nível no mesmo tick e chama syncMaxPv/syncMaxPm
          // (slices/vitais.ts), que ajustam os tetos e reclampam os atuais.
          state.isDirty = true;
        }),

      updateGod: (god) =>
        set((state) => {
          if (!state.character) return;
          state.character.god = god;
          state.isDirty = true;
        }),

      updateBaseAttribute: (attr, value) =>
        set((state) => {
          if (!state.character) return;
          const campo = CAMPO_BASE[attr];
          const prev = state.character[campo];
          const next = Math.max(VALOR_BASE_MIN, Math.min(VALOR_BASE_MAX, value));
          state.character[campo] = next;
          state.isDirty = true;

          // Se a INT diminuiu, apenas as perícias bônus de INT são reiniciadas.
          // As perícias da classe independem de Inteligência e são preservadas.
          if (attr === "int" && next < prev && state.intTrainedSkills.length > 0) {
            state.intTrainedSkills = [];
          }
        }),

      toggleAbility: (abilityId) =>
        set((state) => {
          const i = state.activeToggles.indexOf(abilityId);
          if (i >= 0) state.activeToggles.splice(i, 1);
          else state.activeToggles.push(abilityId);
        }),
    };
  })
);

// ============================================================
// SELETORES DERIVADOS
// ============================================================

// Fatia da store que vira Character.creationState no banco. Existe para os
// pontos de gravação (POST de criação, PATCH da ficha viva) montarem o MESMO
// blob sem repetir a lista de campos — esquecer um aqui é perder dado salvo.
// Uso NÃO reativo (devolve objeto novo a cada chamada): chame de dentro de um
// handler/efeito com useCharacterStore.getState(), nunca como seletor.
export function selectCreationSource(state: CharacterState): CreationStateSource {
  return {
    origin: state.origin,
    classAbilitiesChoices: state.classAbilitiesChoices,
    knownSpells: state.knownSpells,
    extraSpells: state.extraSpells,
    extraPowers: state.extraPowers,
    poderesDaForja: state.poderesDaForja,
    bonusSpellsLimit: state.bonusSpellsLimit,
    mainHandGrip: state.mainHandGrip,
    creationInventory: state.creationInventory,
    equippedItems: state.equippedItems,
    tibares: state.tibares,
    devotion: state.devotion,
    classTrainedSkills: state.classTrainedSkills,
    intTrainedSkills: state.intTrainedSkills,
  };
}

// União de TODAS as perícias treinadas do personagem:
//   fixas da classe  +  escolhas de classe (Bloco 1)  +  bônus de INT (Bloco 2)
// Fonte única da verdade para travas anti-duplicação (ex.: Origens).
// Versão pura (recebe o state) — útil fora de componentes React.
export function selectAllTrainedSkills(state: CharacterState): string[] {
  const fixed = state.character?.classes[0]?.class.fixedSkills ?? [];
  return [...fixed, ...state.classTrainedSkills, ...state.intTrainedSkills];
}

// Hook estável para componentes: memoiza pela REFERÊNCIA das três fatias,
// evitando recriar o array (e re-renders) a cada update não relacionado.
export function useAllTrainedSkills(): string[] {
  const fixedSkills = useCharacterStore((s) => s.character?.classes[0]?.class.fixedSkills);
  const classTrainedSkills = useCharacterStore((s) => s.classTrainedSkills);
  const intTrainedSkills = useCharacterStore((s) => s.intTrainedSkills);
  return useMemo(
    () => [...(fixedSkills ?? []), ...classTrainedSkills, ...intTrainedSkills],
    [fixedSkills, classTrainedSkills, intTrainedSkills]
  );
}

// ─── Snapshot do creationState pra persistência ───────────────
// Blob pronto pro PATCH da ficha JÁ SALVA (a rota substitui o creationState
// inteiro, não mescla). Fica em cima de selectCreationSource de propósito:
// duas listas de campos concorrentes acabariam divergindo, e o lado que
// esquecesse um campo novo apagaria esse dado de quem salvasse por ali.
export function snapshotCreationState(): CreationStateBlob {
  return serializeCreationState(selectCreationSource(useCharacterStore.getState()));
}
