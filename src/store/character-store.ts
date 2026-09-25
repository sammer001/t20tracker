// ============================================================
// CHARACTER STORE — Zustand
// ============================================================

import { useMemo } from "react";
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import type { Character, AttributeKey, God } from "../types/index";
import { toCreationItem } from "../lib/constants/items";
import type { CreationItem, EquipSlot, WeaponGrip } from "../lib/constants/items";
import { ARCANE_FOCI } from "../lib/constants/classAbilities";
import type {
  AbilityChoiceData,
  ClassAbilityChoice,
  ArcanePathChoiceData,
} from "../lib/constants/classAbilities";
import type { Grant } from "../types/grants";
import type { DevotionState, ChosenEnergy } from "../types/devotion";
import { maxPM } from "../lib/engine/grants";
import { buildCharacter, type RaceOption, type ClassOption } from "../lib/character/buildCharacter";
import {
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
import { reinject } from "./slices/reinject";
import { criarFatiaDeOrigem, type FatiaDeOrigem } from "./slices/origem";
import { criarFatiaDeEscolhas, type FatiaDeEscolhas } from "./slices/escolhas";
import { clampPv } from "../lib/engine/morte";

export interface CharacterState extends FatiaDeTibares, FatiaDePericias, FatiaDeMagias, FatiaDeDevocao, FatiaDeInventario, FatiaDeOrigem, FatiaDeEscolhas {
  character: Character | null;
  isDirty: boolean;
  isSaving: boolean;
  // true = a ficha veio do banco (tem linha em `characters`), então escolhas
  // feitas DEPOIS da criação (poder de nível, item de origem) precisam ser
  // persistidas na hora — durante a criação isso é false e quem salva é o
  // SaveCharacterButton, no fim do wizard.
  isPersisted: boolean;

  // Rascunho de criação (antes de materializar o Character ao confirmar a Classe)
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


  // Itens selecionados durante a criação (pool → inventário / mochila)
  creationInventory: CreationItem[];

  // Itens equipados na ficha (slot → item)
  equippedItems: Partial<Record<EquipSlot, CreationItem>>;

  // Cargo por instância de mount/vehicle equipado: instanceId → itens carregados.
  vehicleStorage: Record<string, CreationItem[]>;
  moveToVehicle: (itemInstanceId: string, vehicleInstanceId: string) => void;
  removeFromVehicle: (itemInstanceId: string, vehicleInstanceId: string) => void;

  // Ações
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
  updateLevel: (level: number) => void;
  updateBaseAttribute: (attr: AttributeKey, value: number) => void;
  // PV atual (play-state): clamp -max..max. `max` vem do MOTOR (derived.maxPv)
  // pela ficha — mesma disciplina de updatePm. Sem ele, cai no maxHp já
  // sincronizado por syncMaxPv.
  updateHp: (currentHp: number, max?: number) => void;
  // Espelha o PV máximo do motor no personagem (coluna maxHp, usada pela
  // listagem e pelo save). Idempotente: só marca isDirty se algo mudou.
  syncMaxPv: (maxPv: number) => void;
  // Espelha o PM máximo do motor no personagem (coluna maxPm), pela mesma
  // razão do syncMaxPv: a SALA precisa do teto de PM sem rodar o motor de
  // cada jogador, e quem sabe calcular é a ficha.
  syncMaxPm: (maxPm: number) => void;
  // PM atual (play-state): clamp 0..max. `max` vem do seletor (maxMana) na
  // ficha, mantendo o cálculo de PM numa fonte única (o hook), não duplicado.
  updatePm: (value: number, max: number) => void;
  updateGod: (god: God | undefined) => void;
  clearCharacter: () => void;

  // Bônus raciais flexíveis
  toggleFlexibleBonus: (attr: AttributeKey) => void;
  clearFlexibleBonuses: () => void;

  // Inventário de criação
  setCreationInventory: (items: CreationItem[]) => void;
  // ─── Mochila editável depois da criação ────────────────────
  // Quem chega com a ficha pronta do papel precisa lançar o que já carrega, e
  // quem joga precisa poder largar/vender/perder item — QUALQUER item.
  //
  // Aqui havia uma trava por `granted`, na leitura de que esse campo marcava
  // "efeito de uma escolha, volta sozinho". Não marca: toCreationItem carimba
  // granted em tudo que resolve pelo nome do catálogo — kit inicial, origem,
  // símbolo sagrado da devoção —, ou seja, a mochila inteira de um personagem
  // de verdade. Na prática a trava escondia o botão de remover em toda ficha
  // real, e só o item adicionado à mão aparecia removível.
  //
  // Remover é seguro: a mochila da ficha É creationInventory (carga, símbolo
  // sagrado e tudo o mais leem daí), e as fontes que injetam item só
  // reinjetam quando MUDAM (trocar origem, refazer o kit no assistente) —
  // não a cada derivação.
  addInventoryItem: (item: CreationItem) => void;
  removeInventoryItem: (instanceId: string) => void;
  // Kit inicial de nível 1 (Parte 2): substitui os itens kit-* no inventário
  // (idempotente) a partir dos nomes escolhidos nos dropdowns do passo.
  setStartingKit: (itemNames: string[]) => void;
  clearCreationInventory: () => void;
  // Reskin: nome/descrição próprios de UMA instância da mochila. Campo vazio
  // (ou ausente) APAGA o custom — é assim que o "Restaurar original" funciona,
  // sem precisar guardar o valor do catálogo em lugar nenhum.
  setItemCustomization: (
    instanceId: string,
    custom: { customName?: string; customDescription?: string }
  ) => void;


  // Equipamentos da ficha (paper doll)
  mainHandGrip: WeaponGrip;
  setMainHandGrip: (grip: WeaponGrip) => void;
  equipItem: (item: CreationItem, slot: EquipSlot) => void;
  unequipItem: (slot: EquipSlot) => void;

  // Habilidades ATIVAS ligadas (Golpe Divino, etc.). Efêmero: é estado de
  // jogo, não de ficha — não é persistido, some ao recarregar.
  activeToggles: string[];
  toggleAbility: (abilityId: string) => void;

  // Origem do personagem
  origin: string | null;
  setOrigin: (id: string | null) => void;
  toggleOriginBenefit: (benefitId: string) => void;
  clearOrigin: () => void;

  // Magias conhecidas
  // Bônus ao limite de magias (ex.: Mago do Caminho do Arcanista concede +1)

  // ─── Extras concedidos fora das regras (o mestre deu) ───────
  // Magia/poder que o personagem TEM mas que não sai de nenhum orçamento:
  // a magia de assinatura que o mestre liberou, o poder de recompensa de
  // aventura. Ficam separados de knownSpells/resolvedChoices de propósito —
  // misturá-los ali faria o orçamento da classe e as escolhas pendentes
  // contarem coisas que a regra não concedeu.

  // Sub-escolhas das Habilidades de Classe (chave = ability.id)
  // ex.: { "arcanista-caminho": { data: "mago", isFinalized: true } }
  classAbilitiesChoices: Record<string, ClassAbilityChoice>;
  setClassAbilityChoice: (abilityId: string, choiceData: AbilityChoiceData) => void;
  // Trancamento permanente da escolha (sela a sub-escolha, sem mais edição)
  finalizeAbilityChoice: (abilityId: string) => void;
  // Reversão da etapa de Habilidades de Classe (botão "Voltar"): desfaz as
  // sub-escolhas E todos os efeitos injetados (Grimório/Foco, bônus de magia),
  // sem deixar item órfão. Idempotente.
  revertClassAbilities: () => void;

  // ─── Resolução unificada de escolhas (Motor de Grants) ──────
  // Generaliza isFinalized: choiceId → grants efetivamente escolhidos.
  // Cobre num só lugar: distribuição racial, caminho do Arcanista,
  // perícia do Ladino e benefícios de Origem.
  resolvedChoices: Record<string, Grant[]>;
  resolveChoice: (choiceId: string, grants: Grant[]) => void;
  clearResolvedChoice: (choiceId: string) => void;

  // ─── Devoção (eixo transversal — nova fonte de Grants) ──────
  devotion: DevotionState | null;
  // PM atual (play-state). null = não rastreado ainda; usado pela
  // regra de obrigação violada (violateObligation zera para 0).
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


export const useCharacterStore = create<CharacterState>()(
  // As fatias recebem o mesmo (set, get, store) e cada uma devolve a parte que
  // é dela. O que ainda não foi fatiado continua aqui embaixo, com o mesmo
  // `set`/`get` de sempre — a migração é incremental de propósito.
  immer((...a) => {
    const [set, get] = a;
    return {
    ...criarFatiaDeTibares(...a),
    ...criarFatiaDePericias(...a),
    ...criarFatiaDeMagias(...a),
    ...criarFatiaDeDevocao(...a),
    ...criarFatiaDeInventario(...a),
    ...criarFatiaDeOrigem(...a),
    ...criarFatiaDeEscolhas(...a),

    character: null,
    isDirty: false,
    isSaving: false,
    isPersisted: false,
    draftName: "",
    draftRaceId: null,
    draftClassId: null,
    flexibleRacialBonuses: [],
    activeToggles: [],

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

    setCharacter: (character) =>
      set((state) => {
        state.character = character;
        state.isPersisted = false;
        state.isDirty = false;
        state.flexibleRacialBonuses = [];
        state.classTrainedSkills = [];
        state.intTrainedSkills = [];
        state.creationInventory = [];
        state.tibares = 0;
        state.equippedItems = {};
        state.vehicleStorage = {};
        state.origin = null;
        state.knownSpells = [];
        state.extraSpells = [];
        state.extraPowers = [];
        // Trocar de classe invalida todas as sub-escolhas de habilidades
        // e qualquer efeito colateral derivado delas (ex.: bônus do Mago).
        state.classAbilitiesChoices = {};
        state.bonusSpellsLimit = 0;
        state.resolvedChoices = {};
        state.mainHandGrip = "1H";
        state.devotion = null;
        state.currentPm = null;
      }),

    markPersisted: (id) =>
      set((state) => {
        if (state.character) state.character.id = id;
        state.isPersisted = true;
      }),

    hydrateFromDb: (character, resolvedChoices, creationState) =>
      set((state) => {
        const resolved = resolveCreationState(creationState);
        state.character = character;
        state.isDirty = false;
        state.isPersisted = true;
        state.flexibleRacialBonuses = [];
        state.classTrainedSkills = resolved.classTrainedSkills;
        state.intTrainedSkills = resolved.intTrainedSkills;
        state.creationInventory = resolved.creationInventory;
        state.tibares = resolved.tibares;
        state.equippedItems = resolved.equippedItems;
        state.vehicleStorage = {};
        state.origin = resolved.origin;
        state.knownSpells = resolved.knownSpells;
        state.extraSpells = resolved.extraSpells;
        state.extraPowers = resolved.extraPowers;
        state.classAbilitiesChoices = resolved.classAbilitiesChoices;
        state.bonusSpellsLimit = resolved.bonusSpellsLimit;
        state.resolvedChoices = resolvedChoices;
        state.mainHandGrip = resolved.mainHandGrip;
        // resolved.devotion já carrega o godId (real ou "bem"/"panteao") —
        // não depende de character.god, que fica null pras devoções sem
        // deus específico (sem linha em `gods` pra apontar via FK).
        state.devotion = resolved.devotion;
        // Play-state de PM vem do banco (null = nunca gastou → ficha mostra cheio).
        state.currentPm = character.currentPm ?? null;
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

        // PV máximo NÃO é recalculado aqui: quem manda é o motor. A ficha
        // reflete o novo nível no mesmo tick e chama syncMaxPv, que ajusta
        // maxHp e reclampa currentHp (inclusive ao DESCER de nível).
        const primaryClass = state.character.classes[0]?.class;

        if (state.currentPm !== null && primaryClass) {
          const attrMap: Record<AttributeKey, keyof Character> = {
            str: "baseStr", dex: "baseDex", con: "baseCon",
            int: "baseInt", wis: "baseWis", cha: "baseCha",
          };
          const pmAttr = primaryClass.primaryAttribute as AttributeKey;
          const pmAttrScore = (state.character as unknown as Record<string, number>)[attrMap[pmAttr]];
          const pmAttrBaseMod = Math.floor((pmAttrScore - 10) / 2);
          const pmAttrRaceBonus =
            ((state.character.race as unknown as Record<string, number>)[`${pmAttr}Bonus`] ?? 0) +
            state.flexibleRacialBonuses.filter((a) => a === pmAttr).length;
          const pmClasses = state.character.classes.map((c) => ({
            pmPerLevel: c.class.manaPerLevel || c.class.initialMana,
            level: c.classLevel,
          }));
          const maxMana = maxPM(pmClasses, pmAttrBaseMod + pmAttrRaceBonus);
          state.currentPm = Math.max(0, Math.min(state.currentPm, maxMana));
        }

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
        const attrMap: Record<AttributeKey, keyof Character> = {
          str: "baseStr", dex: "baseDex", con: "baseCon",
          int: "baseInt", wis: "baseWis", cha: "baseCha",
        };
        const prev = (state.character as unknown as Record<string, number>)[attrMap[attr]];
        const next = Math.max(1, Math.min(30, value));
        (state.character as unknown as Record<string, number>)[attrMap[attr]] = next;
        state.isDirty = true;

        // Se a INT diminuiu, apenas as perícias bônus de INT são reiniciadas.
        // As perícias da classe independem de Inteligência e são preservadas.
        if (attr === "int" && next < prev && state.intTrainedSkills.length > 0) {
          state.intTrainedSkills = [];
        }
      }),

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
        if (state.character.maxPm === maxPm) return;
        state.character.maxPm = maxPm;
        // Sem marcar isDirty: espelhar o motor não é edição do jogador — é o
        // mesmo contrato do syncMaxPv. Quem salva é a próxima escrita real.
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

    clearCharacter: () =>
      set((state) => {
        state.character = null;
        state.isPersisted = false;
        state.isDirty = false;
        state.flexibleRacialBonuses = [];
        state.classTrainedSkills = [];
        state.intTrainedSkills = [];
        state.creationInventory = [];
        state.tibares = 0;
        state.equippedItems = {};
        state.vehicleStorage = {};
        state.origin = null;
        state.knownSpells = [];
        state.extraSpells = [];
        state.extraPowers = [];
        // Trocar de classe invalida todas as sub-escolhas de habilidades
        // e qualquer efeito colateral derivado delas (ex.: bônus do Mago).
        state.classAbilitiesChoices = {};
        state.bonusSpellsLimit = 0;
        state.resolvedChoices = {};
        state.mainHandGrip = "1H";
        state.devotion = null;
        state.currentPm = null;
      }),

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

    // ── Bloco 1: escolhas dentre as perícias da CLASSE ──────────
    toggleAbility: (abilityId) =>
      set((state) => {
        const i = state.activeToggles.indexOf(abilityId);
        if (i >= 0) state.activeToggles.splice(i, 1);
        else state.activeToggles.push(abilityId);
      }),

  };
  })
);


// Escolher um item no picker (pendingChoices) precisa colocá-lo na mochila —
// resolvedChoices sozinho só alimenta o motor de grants, não o inventário.
export function syncChoiceItems(
  state: CharacterState,
  choiceId: string,
  grants: Grant[]
) {
  reinject(
    state,
    `choice-${choiceId}-`,
    grants.flatMap((g, idx) =>
      g.type === "item"
        ? Array.from({ length: g.qty ?? 1 }, (_, n) =>
            toCreationItem(g.itemId, `choice-${choiceId}-${idx}-${n}`)
          )
        : []
    )
  );
}

// ============================================================
// EFEITOS COLATERAIS — Caminho do Arcanista
// ============================================================
// Recebe o draft (immer) e injeta itens/bônus conforme o caminho.
// Itens usam o prefixo "arcana-" (mesmo padrão dos itens de origem),
// ficando visíveis na mochila do paper-doll e sobrevivendo aos passos
// seguintes (Origem e Inventário preservam itens não-prefixados deles).
export function applyArcanePathEffects(state: CharacterState, data: ArcanePathChoiceData) {
  // Idempotência TOTAL: a função RECONSTRÓI os efeitos do caminho, nunca
  // acumula. Zera tanto os itens arcanos previamente injetados quanto o bônus
  // de magia — assim chamá-la duas vezes (ou trocar de caminho sem revert)
  // produz o mesmo estado, sem depender do guard externo de finalize.
  state.creationInventory = state.creationInventory.filter(
    (i) => !i.instanceId.startsWith("arcana-")
  );
  state.bonusSpellsLimit = 0;

  if (data.path === "mago") {
    // Mago: inicia com um Grimório (equipável como foco de conjuração) e
    // aprende uma magia extra de 1º Círculo.
    state.creationInventory.push({
      instanceId: "arcana-grimorio",
      name: "Grimório",
      category: "gear",
      weight: 1,
      price: "—",
      equipSlot: "offHand",
      traits: ["foco"],
      description:
        "Tomo encadernado em couro escuro, lavrado com filigranas de prata nas bordas. Foco de conjuração: o Mago precisa empunhá-lo para lançar suas magias.",
    });
    state.bonusSpellsLimit += 1;
  } else if (data.path === "bruxo" && data.focus) {
    // Bruxo: o Foco escolhido vira um item físico equipável. O slot depende
    // do tipo (implemento de mão → mainHand; Orbe → accessory).
    const focusDef = ARCANE_FOCI.find((f) => f.label === data.focus);
    state.creationInventory.push({
      instanceId: "arcana-foco",
      name: `Foco: ${data.focus}`,
      category: "gear",
      weight: 0.5,
      price: "—",
      equipSlot: focusDef?.equipSlot ?? "offHand",
      traits: ["foco"],
      description: `Foco arcano (${data.focus}) — canaliza a magia do Bruxo através do pacto firmado com seu patrono.`,
    });
  }
  // Feiticeiro: a Linhagem fica registrada em data.lineage (sem item físico).
}

// ============================================================
// SELETORES DERIVADOS
// ============================================================

// União de TODAS as perícias treinadas do personagem:
//   fixas da classe  +  escolhas de classe (Bloco 1)  +  bônus de INT (Bloco 2)
// Fonte única da verdade para travas anti-duplicação (ex.: Origens).
// Versão pura (recebe o state) — útil fora de componentes React.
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
