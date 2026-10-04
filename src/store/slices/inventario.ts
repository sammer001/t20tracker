// ============================================================
// FATIA: INVENTÁRIO, EQUIPAMENTO E CARGA DE VEÍCULOS
// ============================================================
// A mochila da criação, o que está equipado em cada slot, e o que cada
// montaria ou veículo carrega.
//
// `vehicleStorage` é indexado por instanceId do veículo, não por slot: o que
// um cavalo carrega continua sendo dele mesmo se ele for desequipado e
// reequipado. Desequipar devolve a carga à mochila — ver unequipItem.
//
// Esta fatia é a que mais é TOCADA de fora: trocar de origem devolve itens,
// escolher um item numa pendência o coloca aqui, a devoção empurra o símbolo
// sagrado. Isso é próprio do domínio (tudo que se ganha vira item). O caminho
// comum é `reinject` (slices/reinject.ts); `syncChoiceItems`, que põe na
// mochila o item escolhido numa pendência, mora na fatia de escolhas.

import { toCreationItem } from "../../lib/constants/items";
import type { CreationItem, CreationItemDef, EquipSlot, WeaponGrip } from "../../lib/constants/items";
import type { CriadorDeFatia } from "./tipos";
import { reinject } from "./reinject";

export interface FatiaDeInventario {
  /** Itens selecionados durante a criação (pool → inventário / mochila). */
  creationInventory: CreationItem[];
  /** Itens equipados na ficha (slot → item). */
  equippedItems: Partial<Record<EquipSlot, CreationItem>>;
  /** Cargo por instância de mount/vehicle equipado: instanceId → itens. */
  vehicleStorage: Record<string, CreationItem[]>;
  mainHandGrip: WeaponGrip;
  setCreationInventory: (items: CreationItem[]) => void;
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
  /**
   * Troca a cópia de um item da Forja pela versão nova, na mesma instância
   * (o reskin, o slot em que está e a carga que leva continuam). Só mexe em
   * item que veio da Forja — é o "atualizar" do aviso de versão nova.
   */
  atualizarItemDaForja: (instanceId: string, def: CreationItemDef, version: number) => void;
  // Equipamentos da ficha (paper doll).
  setMainHandGrip: (grip: WeaponGrip) => void;
  equipItem: (item: CreationItem, slot: EquipSlot) => void;
  unequipItem: (slot: EquipSlot) => void;
  moveToVehicle: (itemInstanceId: string, vehicleInstanceId: string) => void;
  removeFromVehicle: (itemInstanceId: string, vehicleInstanceId: string) => void;
}

export const criarFatiaDeInventario: CriadorDeFatia<FatiaDeInventario> = (set) => ({
  creationInventory: [],
  equippedItems: {},
  vehicleStorage: {},
  mainHandGrip: "1H",

  setCreationInventory: (items) =>
    set((state) => {
      state.creationInventory = items;
    }),

  setStartingKit: (itemNames) =>
    set((state) => {
      // Remove kit anterior (inventário + equipados) e injeta o novo.
      reinject(
        state,
        "kit-",
        itemNames.map((name, idx) => toCreationItem(name, `kit-${name}-${idx}`))
      );
      state.isDirty = true;
    }),

  clearCreationInventory: () =>
    set((state) => {
      state.creationInventory = [];
    }),

  setItemCustomization: (instanceId, custom) =>
    set((state) => {
      // A MESMA instância pode estar em três lugares ao mesmo tempo:
      // creationInventory (sempre), equippedItems (se equipada) e
      // vehicleStorage (se estiver no cargo de uma montaria/veículo).
      // equipItem guarda o item por VALOR, então escrever só num deles
      // deixava a ficha divergindo de si mesma — o nome novo aparecia na
      // mochila e o antigo continuava no slot equipado.
      const alvos: CreationItem[] = [];
      for (const it of state.creationInventory) {
        if (it.instanceId === instanceId) alvos.push(it);
      }
      for (const it of Object.values(state.equippedItems)) {
        if (it && it.instanceId === instanceId) alvos.push(it);
      }
      for (const carga of Object.values(state.vehicleStorage)) {
        for (const it of carga) {
          if (it.instanceId === instanceId) alvos.push(it);
        }
      }

      const nome = custom.customName?.trim();
      const desc = custom.customDescription?.trim();
      for (const item of alvos) {
        if (nome) item.customName = nome;
        else delete item.customName;
        if (desc) item.customDescription = desc;
        else delete item.customDescription;
      }
    }),

  setMainHandGrip: (grip) =>
    set((state) => {
      // Apenas armas versáteis alternam a empunhadura. Armas de uma mão
      // ficam travadas em 1H e armas de duas mãos em 2H.
      const main = state.equippedItems.mainHand;
      if (!main?.traits?.includes("versatil")) return;

      state.mainHandGrip = grip;

      // Passar para 2H libera a outra mão: desequipa a offHand (escudo
      // incluso — não se empunha escudo com uma arma a duas mãos).
      if (grip === "2H") {
        delete state.equippedItems.offHand;
      }
    }),

  equipItem: (item, slot) =>
    set((state) => {
      if (slot === "none") return;

      // Trava de ocupação: mão secundária (escudo incluso, que mora nela)
      // fica bloqueada enquanto a principal estiver empunhada a 2 mãos
      // (arma pesada OU versátil em 2H).
      if (slot === "offHand" && state.mainHandGrip === "2H") return;

      // Se o slot já tinha um mount/vehicle com cargo, derrama-o na mochila
      // antes de substituir (evita órfão em vehicleStorage).
      const prev = state.equippedItems[slot];
      if (prev && state.vehicleStorage[prev.instanceId]) {
        state.creationInventory.push(...state.vehicleStorage[prev.instanceId]);
        delete state.vehicleStorage[prev.instanceId];
      }

      state.equippedItems[slot] = item;

      if (slot === "mainHand") {
        if (item.traits?.includes("duas-maos")) {
          // Duas mãos: força 2H e libera a offHand (escudo incluso, devolve à mochila).
          state.mainHandGrip = "2H";
          delete state.equippedItems.offHand;
        } else {
          // Versátil entra sempre em 1H; arma comum também é 1H.
          state.mainHandGrip = "1H";
        }
      }
    }),

  addInventoryItem: (item) =>
    set((state) => {
      if (state.creationInventory.some((i) => i.instanceId === item.instanceId)) return;
      state.creationInventory.push(item);
    }),

  removeInventoryItem: (instanceId) =>
    set((state) => {
      const item = state.creationInventory.find((i) => i.instanceId === instanceId);
      if (!item) return;
      state.creationInventory = state.creationInventory.filter(
        (i) => i.instanceId !== instanceId
      );
      // O item pode estar EQUIPADO (a mochila mostra só os que não estão,
      // mas nada impede o chamador de pedir a remoção de outro) e pode ser
      // uma montaria/veículo com carga: sem devolver o cargo, aqueles itens
      // ficariam órfãos em vehicleStorage, contando carga que não existe.
      for (const [slot, equipado] of Object.entries(state.equippedItems) as [
        EquipSlot,
        CreationItem | undefined
      ][]) {
        if (equipado?.instanceId === instanceId) {
          delete state.equippedItems[slot];
          if (slot === "mainHand") state.mainHandGrip = "1H";
        }
      }
      const carga = state.vehicleStorage[instanceId];
      if (carga) {
        state.creationInventory.push(...carga);
        delete state.vehicleStorage[instanceId];
      }
    }),

  atualizarItemDaForja: (instanceId, def, version) =>
    set((state) => {
      // Mesma instância em até três lugares, como no reskin (setItemCustomization):
      // trocar só na mochila deixaria o slot equipado com a versão antiga.
      const trocar = (it: CreationItem): CreationItem => {
        if (it.instanceId !== instanceId || !it.forja) return it;
        return {
          ...def,
          instanceId: it.instanceId,
          custom: true,
          forja: { id: it.forja.id, version },
          ...(it.granted ? { granted: true } : {}),
          ...(it.customName ? { customName: it.customName } : {}),
          ...(it.customDescription ? { customDescription: it.customDescription } : {}),
        };
      };
      state.creationInventory = state.creationInventory.map(trocar);
      for (const [slot, it] of Object.entries(state.equippedItems) as [EquipSlot, CreationItem | undefined][]) {
        if (it) state.equippedItems[slot] = trocar(it);
      }
      for (const [dono, carga] of Object.entries(state.vehicleStorage)) {
        state.vehicleStorage[dono] = carga.map(trocar);
      }
    }),

  moveToVehicle: (itemInstanceId, vehicleInstanceId) =>
    set((state) => {
      const idx = state.creationInventory.findIndex((i) => i.instanceId === itemInstanceId);
      if (idx === -1) return;
      const [item] = state.creationInventory.splice(idx, 1);
      if (!state.vehicleStorage[vehicleInstanceId]) state.vehicleStorage[vehicleInstanceId] = [];
      state.vehicleStorage[vehicleInstanceId].push(item);
    }),

  removeFromVehicle: (itemInstanceId, vehicleInstanceId) =>
    set((state) => {
      const list = state.vehicleStorage[vehicleInstanceId];
      if (!list) return;
      const idx = list.findIndex((i) => i.instanceId === itemInstanceId);
      if (idx === -1) return;
      const [item] = list.splice(idx, 1);
      state.creationInventory.push(item);
    }),

  unequipItem: (slot) =>
    set((state) => {
      const removed = state.equippedItems[slot];
      if (removed && state.vehicleStorage[removed.instanceId]) {
        state.creationInventory.push(...state.vehicleStorage[removed.instanceId]);
        delete state.vehicleStorage[removed.instanceId];
      }
      delete state.equippedItems[slot];
      if (slot === "mainHand") state.mainHandGrip = "1H";
    }),
});
