"use client";

import { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useCharacterStore } from "../../store/character-store";
import { CREATION_ITEMS, CATEGORY_LABEL, itemDisplayName } from "../../lib/constants/items";
import type { CreationItem } from "../../lib/constants/items";
import { DamageBadge } from "../ui/DamageBadge";

interface InventoryManagerProps {
  onConfirm: () => void;
}

export function InventoryManager({ onConfirm }: InventoryManagerProps) {
  const character          = useCharacterStore((s) => s.character);
  const creationInventory  = useCharacterStore((s) => s.creationInventory);
  const setCreationInventory = useCharacterStore((s) => s.setCreationInventory);

  const [activeItem, setActiveItem] = useState<CreationItem | null>(null);

  const primaryClass = character?.classes[0]?.class;

  // Build full pool from class kit, assigning a unique instanceId per slot
  const allClassItems: CreationItem[] = (primaryClass?.initialEquipment ?? [])
    .map((itemName, index) => {
      const def = CREATION_ITEMS[itemName];
      if (!def) return null;
      return { ...def, instanceId: `${itemName}-${index}` };
    })
    .filter((item): item is CreationItem => item !== null);

  const inventoryIds = new Set(creationInventory.map((i) => i.instanceId));
  const poolItems    = allClassItems.filter((i) => !inventoryIds.has(i.instanceId));

  const totalWeight  = creationInventory.reduce((sum, i) => sum + i.weight, 0);

  function handleDragStart(event: DragStartEvent) {
    const found = allClassItems.find((i) => i.instanceId === event.active.id) ?? null;
    setActiveItem(found);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveItem(null);
    if (!over) return;

    const id   = active.id as string;
    const item = allClassItems.find((i) => i.instanceId === id);
    if (!item) return;

    const inInventory = inventoryIds.has(id);

    if (over.id === "inventory-zone" && !inInventory) {
      setCreationInventory([...creationInventory, item]);
    } else if (over.id === "pool-zone" && inInventory) {
      setCreationInventory(creationInventory.filter((i) => i.instanceId !== id));
    }
  }

  if (!character || !primaryClass) return null;

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="min-h-screen bg-canvas text-ink font-serif px-4 py-12">
        <div className="max-w-4xl mx-auto">

          {/* ── Cabeçalho ──────────────────────────────────── */}
          <div className="text-center mb-8">
            <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-2">
              Criação · Etapa 6 de 6
            </p>
            <h2 className="text-3xl font-bold text-brand">Inventário Inicial</h2>
            <p className="text-inkSoft font-sans text-sm mt-1">
              {character.name} · {character.race.name} · {primaryClass.name}
            </p>
          </div>

          {/* ── Instrução ──────────────────────────────────── */}
          <div className="mb-6 bg-canvas border border-line rounded-xl px-4 py-3">
            <p className="text-[10px] font-sans text-inkSoft leading-relaxed">
              Arraste os itens do{" "}
              <span className="text-brand font-semibold">Kit da Classe</span> para o{" "}
              <span className="text-ok font-semibold">Inventário</span> para
              pegá-los. Você pode devolver arrastando de volta. Todos os itens são opcionais.
            </p>
          </div>

          {/* ── Zonas de drag ──────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <PoolZone items={poolItems} className={primaryClass.name} />
            <InventoryZone items={creationInventory} totalWeight={totalWeight} />
          </div>

          {/* ── Confirmar ──────────────────────────────────── */}
          <div className="mt-8 space-y-2">
            <button
              onClick={onConfirm}
              className="w-full py-3.5 bg-brand text-surface font-bold rounded-xl font-serif text-base tracking-wide transition-all hover:bg-brandDark active:scale-[0.99]"
            >
              Finalizar Personagem →
            </button>
            <p className="text-center text-xs font-sans text-inkSoft">
              {creationInventory.length === 0
                ? "Você pode continuar sem pegar nenhum item"
                : `${creationInventory.length} item${creationInventory.length !== 1 ? "ns" : ""} no inventário · ${totalWeight.toFixed(1)} kg`}
            </p>
          </div>
        </div>
      </div>

      <DragOverlay>
        {activeItem && <ItemGhost item={activeItem} />}
      </DragOverlay>
    </DndContext>
  );
}

// ─── Zona A: Kit da Classe ────────────────────────────────────

function PoolZone({ items, className }: { items: CreationItem[]; className: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: "pool-zone" });

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold">
          Kit de {className}
        </h3>
        <span className="text-[10px] font-sans text-inkSoft">
          {items.length} disponível{items.length !== 1 ? "is" : ""}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={`min-h-[300px] border rounded-xl p-3 space-y-2 transition-all duration-200 ${
          isOver
            ? "border-brand bg-surface"
            : "border-line bg-canvas"
        }`}
      >
        {items.length === 0 ? (
          <div className="flex items-center justify-center h-[260px]">
            <p className="text-inkSoft text-xs font-sans italic">
              Kit completo no inventário
            </p>
          </div>
        ) : (
          items.map((item) => (
            <DraggableItemCard key={item.instanceId} item={item} inInventory={false} />
          ))
        )}
      </div>
    </div>
  );
}

// ─── Zona B: Inventário do Personagem ────────────────────────

function InventoryZone({ items, totalWeight }: { items: CreationItem[]; totalWeight: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: "inventory-zone" });

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold">
          Inventário
        </h3>
        <span className="text-[10px] font-sans text-inkSoft">
          {totalWeight.toFixed(1)} kg
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={`min-h-[300px] border rounded-xl p-3 space-y-2 transition-all duration-200 ${
          isOver
            ? "border-ok bg-surface2"
            : items.length === 0
            ? "border-dashed border-line bg-canvas"
            : "border-line bg-canvas"
        }`}
      >
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[260px] gap-2">
            <span className="text-4xl opacity-10 select-none">↓</span>
            <p className="text-inkSoft text-xs font-sans italic">Arraste itens para cá</p>
          </div>
        ) : (
          items.map((item) => (
            <DraggableItemCard key={item.instanceId} item={item} inInventory={true} />
          ))
        )}
      </div>
    </div>
  );
}

// ─── Card arrastável ──────────────────────────────────────────

function DraggableItemCard({
  item,
  inInventory,
}: {
  item: CreationItem;
  inInventory: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.instanceId,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`rounded-lg border px-3 py-2.5 cursor-grab active:cursor-grabbing select-none transition-colors ${
        inInventory
          ? "bg-surface2 border-line hover:border-ok/60"
          : "bg-surface border-line hover:border-brand/60"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-sm font-semibold truncate ${
              inInventory ? "text-ok" : "text-ink"
            }`}
          >
            {itemDisplayName(item)}
          </p>
          {/* <div>, não <p>: DamageBadge tem raiz <div> e <div> dentro de <p>
              é HTML inválido (quebra a hidratação do React). */}
          <div className="text-[10px] font-sans text-inkSoft mt-0.5 flex items-center flex-wrap gap-1">
            <span>
              {CATEGORY_LABEL[item.category]}
              {item.damage ? ` · ${item.damage.replace(/^\S+\s*/, "")}` : ""}
              {item.defenseBonus !== undefined ? ` · +${item.defenseBonus} DEF` : ""}
            </span>
            {item.damage && <DamageBadge item={item} />}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[10px] font-sans text-inkSoft">{item.weight} kg</p>
          <p className="text-[10px] font-sans text-inkSoft">{item.price}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Ghost do DragOverlay ─────────────────────────────────────

function ItemGhost({ item }: { item: CreationItem }) {
  return (
    <div className="bg-surface border border-brand rounded-lg px-3 py-2.5 shadow-2xl shadow-black/60 rotate-2 w-56">
      <p className="text-sm text-brand font-semibold">{itemDisplayName(item)}</p>
      <p className="text-[10px] font-sans text-inkSoft">{CATEGORY_LABEL[item.category]}</p>
    </div>
  );
}
