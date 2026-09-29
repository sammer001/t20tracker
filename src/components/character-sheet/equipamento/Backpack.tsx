"use client";

// A mochila: itens não equipados, com personalizar e remover.

import { CSS } from "@dnd-kit/utilities";
import { Pencil, Trash2 } from "lucide-react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CATEGORY_LABEL, EQUIP_SLOT_LABEL, TIER_META, itemDisplayName, isReskinned, type CreationItem } from "../../../lib/constants/items";
import { DamageBadge } from "../../ui/DamageBadge";
import { DescriptionPopover, TraitBadges, TierDot } from "./ItemDetails";
import { critProfile } from "../../../lib/engine/weaponBonuses";
import { useDerivedCharacter } from "../../../hooks/useDerivedCharacter";
import { useSheetReadOnly } from "../sheetMode";

// ─── Mochila Droppable ────────────────────────────────────────

export function BackpackZone({
  items,
  draggedItem,
  onItemClick,
  onCustomize,
  onRemove,
}: {
  items: CreationItem[];
  draggedItem: CreationItem | null;
  onItemClick: (item: CreationItem) => void;
  onCustomize: (instanceId: string) => void;
  onRemove: (item: CreationItem) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "backpack", disabled: useSheetReadOnly() });
  const isDragging = draggedItem !== null;

  return (
    <div
      ref={setNodeRef}
      className={`min-h-[280px] border rounded-xl p-3 space-y-1.5 transition-all duration-150 ${
        isOver
          ? "border-ok bg-surface2"
          : isDragging
          ? "border-ok bg-surface2"
          : "border-line bg-canvas"
      }`}
    >
      {items.length === 0 ? (
        <div className="flex items-center justify-center h-[240px]">
          <p className="text-inkSoft text-xs font-sans italic">
            {isDragging ? "Solte aqui para desequipar" : "Todos os itens estão equipados"}
          </p>
        </div>
      ) : (
        items.map((item) => (
          <BackpackItemCard
            key={item.instanceId}
            item={item}
            onItemClick={onItemClick}
            onCustomize={onCustomize}
            onRemove={onRemove}
          />
        ))
      )}
    </div>
  );
}

// ─── Item na mochila (draggable) ──────────────────────────────

function BackpackItemCard({
  item,
  onItemClick,
  onCustomize,
  onRemove,
}: {
  item: CreationItem;
  onItemClick: (item: CreationItem) => void;
  onCustomize: (instanceId: string) => void;
  onRemove: (item: CreationItem) => void;
}) {
  const readOnly = useSheetReadOnly();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.instanceId,
    disabled: readOnly,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.25 : 1,
  };

  const canEquip = !readOnly && item.equipSlot !== "none";
  const derived = useDerivedCharacter();
  const crit = critProfile(item, derived?.resolved.critModifiers ?? []);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onItemClick(item)}
      className={`rounded-lg border px-3 py-2 select-none transition-colors ${
        canEquip
          ? "bg-surface border-line cursor-grab active:cursor-grabbing hover:border-brand/50"
          : "bg-canvas border-line cursor-default opacity-70"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-ink truncate flex items-center gap-1.5">
            <TierDot tier={item.tier} />
            <DescriptionPopover item={item} />
          </p>
          <div className="text-[9px] font-sans text-inkSoft flex items-center flex-wrap gap-1">
            <span>
              {CATEGORY_LABEL[item.category]}
              {item.damage ? ` · ${item.damage.replace(/^\S+\s*/, "")}` : ""}
              {item.defenseBonus ? ` · +${item.defenseBonus} DEF` : ""}
              {!canEquip ? " · só mochila" : ""}
              {item.tier && (
                <span className={TIER_META[item.tier].text}> · {TIER_META[item.tier].label}</span>
              )}
            </span>
            {item.damage && <DamageBadge item={item} crit={crit} />}
          </div>
          <TraitBadges traits={item.traits} />
        </div>
        <div className="text-right shrink-0">
          <div className="flex items-center justify-end mb-1">
            {/* h-11: o lápis nasceu com 20px de alvo, o que já era apertado no
                toque e virou risco de erro agora que a lixeira mora ao lado —
                dois alvos vizinhos de tamanhos muito diferentes. Nos slots do
                boneco ele continua compacto (o card lá é pequeno). */}
            <CustomizeButton item={item} onCustomize={onCustomize} className="h-11 w-11" />
            {/* Vale para QUALQUER item, inclusive os marcados como `granted`:
                esse campo não quer dizer "não dá pra tirar" — toCreationItem o
                carimba em tudo que resolve pelo catálogo (kit inicial, origem,
                símbolo sagrado), que é a mochila inteira de uma ficha real.
                Filtrar por ele escondia o botão justamente onde ele importa. */}
            {!readOnly && <RemoveButton item={item} onRemove={onRemove} />}
          </div>
          <p className="text-[9px] font-sans text-inkSoft">{item.weight} kg</p>
          {canEquip && (
            <p className="text-[9px] font-sans text-inkSoft">
              {item.traits?.includes("distancia")
                ? EQUIP_SLOT_LABEL["rangedWeapon"]
                : item.traits?.includes("leve")
                ? "Principal / Secundária"
                : EQUIP_SLOT_LABEL[item.equipSlot]}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Botão de reskin (lápis) ──────────────────────────────────
// stopPropagation nos DOIS eventos: o card inteiro é draggable e clicável
// (clicar equipa/desequipa), então sem isso abrir o modal também mexeria no
// item — e no toque o pointerdown já iniciaria o arraste.
export function CustomizeButton({
  item,
  onCustomize,
  className,
}: {
  item: CreationItem;
  onCustomize: (instanceId: string) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onCustomize(item.instanceId);
      }}
      title={`Customizar ${itemDisplayName(item)}`}
      aria-label={`Customizar ${itemDisplayName(item)}`}
      className={`shrink-0 flex items-center justify-center rounded-md p-1 transition-colors
                  ${isReskinned(item) ? "text-brand" : "text-inkSoft"}
                  hover:bg-surface2 hover:text-brand ${className ?? ""}`}
    >
      <Pencil className="w-3 h-3" strokeWidth={2} aria-hidden />
    </button>
  );
}

// ─── Botão de remover da mochila ──────────────────────────────
// Mesmo cuidado do lápis com os dois eventos (o card é draggable E clicável):
// sem stopPropagation, remover também tentaria equipar, e no toque o
// pointerdown já iniciaria o arraste.
function RemoveButton({
  item,
  onRemove,
}: {
  item: CreationItem;
  onRemove: (item: CreationItem) => void;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onRemove(item);
      }}
      title={`Remover ${itemDisplayName(item)} da mochila`}
      aria-label={`Remover ${itemDisplayName(item)} da mochila`}
      className="shrink-0 flex h-11 w-11 items-center justify-center rounded-md text-inkSoft transition-colors hover:bg-surface2 hover:text-pv"
    >
      <Trash2 className="w-3 h-3" strokeWidth={2} aria-hidden />
    </button>
  );
}
