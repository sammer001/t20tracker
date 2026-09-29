"use client";

import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { Undo2 } from "lucide-react";
import { useState } from "react";
import { AddBackpackItemButton } from "./BackpackEditor";
import { BODY_GRID, isCompatibleWithSlot, slotForClick } from "./equipamento/slots";
import { BackpackZone } from "./equipamento/Backpack";
import { CompanionSlots } from "../inventory/CompanionSlots";
import { DragGhost } from "./equipamento/ItemDetails";
import { ItemCustomizeDialog } from "./ItemCustomizeDialog";
import { LoadSummary } from "./equipamento/LoadSummary";
import { SlotDropZone } from "./equipamento/SlotDropZone";
import { TibaresWallet } from "./TibaresWallet";
import { itemDisplayName, type CreationItem, type EquipSlot } from "../../lib/constants/items";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import { usePersistCreation } from "./usePersistCreation";
import { useSheetReadOnly } from "./sheetMode";

// ─── Componente principal ─────────────────────────────────────
export function EquipmentSheet() {
  const creationInventory = useCharacterStore((s) => s.creationInventory);
  const equippedItems     = useCharacterStore((s) => s.equippedItems);
  const equipItem         = useCharacterStore((s) => s.equipItem);
  const unequipItem       = useCharacterStore((s) => s.unequipItem);
  const mainHandGrip      = useCharacterStore((s) => s.mainHandGrip);
  const setMainHandGrip   = useCharacterStore((s) => s.setMainHandGrip);
  const derived           = useDerivedCharacter();
  // Ficha em consulta (mestre): o paper doll vira exibição pura — sem drag,
  // sem clique que equipa/desequipa, sem troca de empunhadura.
  const readOnly          = useSheetReadOnly();

  const [draggedItem, setDraggedItem] = useState<CreationItem | null>(null);

  // Reskin: guarda o instanceId, não o item. O modal precisa ler a instância
  // VIVA da store (o "Restaurar original" liga/desliga conforme o que já está
  // salvo); um snapshot congelado no clique ficaria desatualizado.
  const addInventoryItem    = useCharacterStore((s) => s.addInventoryItem);
  const removeInventoryItem = useCharacterStore((s) => s.removeInventoryItem);
  const { persist } = usePersistCreation();

  // Desfazer em vez de confirmar: remover item é ação frequente e barata de
  // reverter, e um diálogo de confirmação a cada largada de item cansa mais do
  // que protege. O item removido fica à mão até o próximo, e é o MESMO objeto
  // (instanceId incluso), então voltar não cria uma cópia nova.
  const [removido, setRemovido] = useState<CreationItem | null>(null);

  const [customizingId, setCustomizingId] = useState<string | null>(null);
  const customizingItem = customizingId
    ? creationInventory.find((i) => i.instanceId === customizingId) ?? null
    : null;

  // ─── Estado de ocupação da mão secundária ──────────────────
  // A offHand fica bloqueada quando a principal está empunhada a 2 mãos:
  // seja por arma de duas mãos, seja por arma versátil alternada para 2H.
  const mainHandItem   = equippedItems.mainHand;
  const offHandBlocked = !!mainHandItem && mainHandGrip === "2H";

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  // IDs dos itens atualmente equipados
  const equippedIds = new Set(
    Object.values(equippedItems)
      .filter((i): i is CreationItem => i !== undefined)
      .map((i) => i.instanceId)
  );

  // Mochila = itens da criação que não estão equipados
  const backpack = creationInventory.filter((i) => !equippedIds.has(i.instanceId));

  // Encontra em qual slot um item está equipado (por instanceId)
  function slotOf(instanceId: string): EquipSlot | null {
    const entry = (Object.entries(equippedItems) as [EquipSlot, CreationItem | undefined][])
      .find(([, item]) => item?.instanceId === instanceId);
    return entry ? entry[0] : null;
  }

  // ─── Handlers DnD ─────────────────────────────────────────
  function handleDragStart(event: DragStartEvent) {
    if (readOnly) return;
    const id = event.active.id as string;
    const item =
      creationInventory.find((i) => i.instanceId === id) ?? null;
    setDraggedItem(item);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setDraggedItem(null);
    if (readOnly || !over) return;

    const activeId   = active.id as string;
    const overId     = over.id as string;
    const fromSlot   = slotOf(activeId);
    const item       = creationInventory.find((i) => i.instanceId === activeId);
    if (!item) return;

    // ── Solto na mochila → desequipa
    if (overId === "backpack") {
      if (fromSlot) unequipItem(fromSlot);
      return;
    }

    // ── Solto num slot → valida com regras T20 e equipa
    const targetSlot = overId as EquipSlot;
    if (!isCompatibleWithSlot(item, targetSlot, offHandBlocked)) return;

    if (fromSlot && fromSlot !== targetSlot) unequipItem(fromSlot);
    equipItem(item, targetSlot);
  }

  // ─── Click handlers (alternativa ao drag) ─────────────────
  // `equipItem` já cuida da substituição quando o slot está ocupado: devolve o
  // item anterior à mochila, derrama a carga de montaria/veículo e reajusta a
  // empunhadura. Ver slotForClick para a escolha do slot.
  function handleBackpackClick(item: CreationItem) {
    if (readOnly) return;
    const alvo = slotForClick(item, equippedItems, offHandBlocked);
    if (alvo) equipItem(item, alvo);
  }

  function handleRemove(item: CreationItem) {
    if (readOnly) return;
    removeInventoryItem(item.instanceId);
    setRemovido(item);
    void persist();
  }

  function handleUndoRemove() {
    if (!removido) return;
    addInventoryItem(removido);
    setRemovido(null);
    void persist();
  }

  function handleSlotClick(slot: EquipSlot) {
    if (readOnly) return;
    if (equippedItems[slot]) unequipItem(slot);
  }

  // ─── Inventário vazio ──────────────────────────────────────
  if (creationInventory.length === 0) {
    return (
      <div className="space-y-3">
        <div className="bg-canvas border border-dashed border-line rounded-xl p-8 text-center">
          <p className="text-inkSoft text-sm font-sans italic">
            Nenhum item selecionado na criação do personagem.
          </p>
          <p className="text-inkSoft text-xs font-sans mt-1">
            Complete a etapa de inventário inicial — ou lance aqui mesmo o que o
            personagem já carrega.
          </p>
          <div className="mt-2 flex justify-center">
            <AddBackpackItemButton />
          </div>
        </div>
        {/* Dinheiro não é item: a bolsa aparece mesmo com a mochila vazia. */}
        <TibaresWallet />
      </div>
    );
  }

  const armorDef  = equippedItems.body?.defenseBonus ?? 0;
  const shieldDef = equippedItems.offHand?.category === "shield"
    ? equippedItems.offHand.defenseBonus ?? 0
    : 0;
  const totalDefBonus = armorDef + shieldDef;

  // Carga (espaços T20) derivada do motor — itens equipados continuam no
  // creationInventory, então já contam. disponíveis = máximo − usados.
  const maxLoad     = derived?.maxLoad     ?? 0;
  const currentLoad = derived?.currentLoad ?? 0;

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* ── Corpo (Paper Doll) ─────────────────────────── */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
              Corpo
            </h3>
            {totalDefBonus > 0 && (
              <span className="text-[10px] font-sans text-ok">
                +{totalDefBonus} DEF equipado
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {BODY_GRID.flat().map((slot, idx) =>
              slot === null ? (
                <div key={`gap-${idx}`} />
              ) : (
                <SlotDropZone
                  key={slot}
                  slot={slot}
                  item={equippedItems[slot]}
                  draggedItem={draggedItem}
                  isCompatible={draggedItem ? isCompatibleWithSlot(draggedItem, slot, offHandBlocked) : false}
                  isBlocked={slot === "offHand" && offHandBlocked}
                  blockedByName={mainHandItem && itemDisplayName(mainHandItem)}
                  grip={mainHandGrip}
                  onGripChange={(g) => { if (!readOnly) setMainHandGrip(g); }}
                  onSlotClick={handleSlotClick}
                  onCustomize={(id) => { if (!readOnly) setCustomizingId(id); }}
                />
              )
            )}
          </div>
        </div>

        {/* ── Mochila ────────────────────────────────────── */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
              Mochila
            </h3>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-sans text-inkSoft">
                {backpack.length} {backpack.length === 1 ? "item" : "itens"}
              </span>
              <AddBackpackItemButton />
            </div>
          </div>

          {/* Carga: espaços usados / total e DISPONÍVEIS (alerta se no limite).
              O dinheiro carregado já entra em `used` (1.000 T$ = 1 espaço). */}
          <LoadSummary used={currentLoad} max={maxLoad} className="mb-2" />

          {/* Bolsa de tibares: +/− para gastar e ganhar depois da criação. */}
          <TibaresWallet className="mb-3" />

          {removido && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2">
              <span className="text-[10px] font-sans text-inkSoft truncate">
                {itemDisplayName(removido)} saiu da mochila
              </span>
              <button
                type="button"
                onClick={handleUndoRemove}
                className="inline-flex min-h-11 shrink-0 items-center gap-1 px-2 text-[11px] font-sans font-semibold text-brand hover:text-brandDark"
              >
                <Undo2 className="h-3 w-3" strokeWidth={2} aria-hidden />
                Desfazer
              </button>
            </div>
          )}

          <BackpackZone
            items={backpack}
            draggedItem={draggedItem}
            onItemClick={handleBackpackClick}
            onCustomize={(id) => { if (!readOnly) setCustomizingId(id); }}
            onRemove={handleRemove}
          />
        </div>

      </div>

      {/* ── Aliados & Veículos ─────────────────────────────── */}
      <div className="mt-6">
        <CompanionSlots />
      </div>

      <DragOverlay dropAnimation={null}>
        {draggedItem && <DragGhost item={draggedItem} />}
      </DragOverlay>

      {customizingItem && (
        <ItemCustomizeDialog
          item={customizingItem}
          onClose={() => setCustomizingId(null)}
        />
      )}
    </DndContext>
  );
}
