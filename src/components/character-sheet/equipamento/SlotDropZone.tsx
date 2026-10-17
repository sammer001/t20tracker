"use client";

// Um slot do corpo: alvo de arrastar, o item equipado nele e a pegada da
// arma (uma ou duas mãos).

import { CSS } from "@dnd-kit/utilities";
import { Lock } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CustomizeButton } from "./Backpack";
import { DamageBadge } from "../../ui/DamageBadge";
import { EQUIP_SLOT_LABEL, itemDisplayName, type CreationItem, type EquipSlot, type WeaponGrip } from "../../../lib/constants/items";
import { TraitBadges, TierDot } from "./ItemDetails";
import { critProfile } from "../../../lib/engine/weaponBonuses";
import { useDerivedCharacter } from "../../../hooks/useDerivedCharacter";
import { useSheetReadOnly } from "../sheetMode";

// ─── Slot Droppable ───────────────────────────────────────────

export function SlotDropZone({
  slot,
  item,
  draggedItem,
  isCompatible,
  isBlocked,
  blockedByName,
  grip,
  onGripChange,
  onSlotClick,
  onCustomize,
}: {
  slot: EquipSlot;
  item: CreationItem | undefined;
  draggedItem: CreationItem | null;
  isCompatible: boolean;
  isBlocked: boolean;
  blockedByName?: string;
  grip: WeaponGrip;
  onGripChange: (grip: WeaponGrip) => void;
  onSlotClick: (slot: EquipSlot) => void;
  onCustomize: (instanceId: string) => void;
}) {
  // Droppable desabilitado → o dnd-kit deixa de registrar este slot como
  // alvo válido, rejeitando qualquer drop sobre ele.
  const readOnly = useSheetReadOnly();
  const { setNodeRef, isOver } = useDroppable({ id: slot, disabled: isBlocked || readOnly });
  const reduce = useReducedMotion();

  const isDragging = draggedItem !== null;

  // ── Slot ocupado pela arma de duas mãos: estado travado ──
  if (isBlocked) {
    return (
      <div
        ref={setNodeRef}
        aria-disabled
        className="rounded-xl border border-line bg-canvas p-2.5 min-h-[90px] flex flex-col opacity-50 cursor-not-allowed select-none"
      >
        <p className="text-[8px] uppercase tracking-widest text-inkSoft font-sans mb-1.5">
          {EQUIP_SLOT_LABEL[slot]}
        </p>
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-1">
          <Lock className="w-4 h-4 text-inkSoft" strokeWidth={1.5} aria-hidden />
          <p className="text-[9px] font-sans italic text-inkSoft leading-tight px-1">
            Ocupado por
            <br />
            <span className="text-inkSoft not-italic font-semibold">
              {blockedByName ?? "arma de duas mãos"}
            </span>
          </p>
        </div>
      </div>
    );
  }

  // Rejeição: arrastar um item INCOMPATÍVEL por cima → vermelho + treme.
  // O tremor só com motion permitido; reduced-motion fica apenas no vermelho.
  const rejecting = isOver && isDragging && !isCompatible;

  const zoneCls = rejecting
    ? "border-alert2 bg-alert2/10"
    : isOver && isCompatible
    ? "border-brand bg-surface shadow-[0_0_18px_rgba(213,33,34,0.35)]"
    : isCompatible && isDragging
    ? "border-brand/70 bg-surface animate-pulse"
    : isDragging && !isCompatible
    ? "border-line bg-canvas opacity-35"
    : item
    ? "border-line bg-surface hover:border-brand/50 cursor-pointer"
    : "border-dashed border-line bg-canvas";

  // Toggle de empunhadura só aparece para arma versátil na mão principal.
  const showGripToggle = slot === "mainHand" && (item?.traits?.includes("versatil") ?? false);

  return (
    <motion.div
      ref={setNodeRef}
      onClick={() => onSlotClick(slot)}
      animate={rejecting && !reduce ? { x: [0, -4, 4, -4, 4, 0] } : { x: 0 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className={`rounded-xl border p-2.5 min-h-[90px] flex flex-col transition-colors duration-150 ${zoneCls}`}
    >
      {/* Label do slot */}
      <p className="text-[8px] uppercase tracking-widest text-inkSoft font-sans mb-1.5">
        {EQUIP_SLOT_LABEL[slot]}
      </p>

      {item ? (
        <>
          <SlottedItemCard item={item} onCustomize={onCustomize} />
          {showGripToggle && <GripToggle grip={grip} onChange={onGripChange} />}
        </>
      ) : (
        <div className={`flex-1 flex items-center justify-center text-[10px] font-sans italic select-none ${
          rejecting ? "text-alert2" : isCompatible && isDragging ? "text-brand/80" : "text-inkSoft"
        }`}>
          {rejecting ? "✕ incompatível" : isCompatible && isDragging ? "Solte aqui" : "—"}
        </div>
      )}
    </motion.div>
  );
}

// ─── Toggle de empunhadura para Armas Versáteis ───────────────
// Estética gótica/alta costura: ouro velho sobre couro escuro.
// stopPropagation impede que o clique no toggle desequipe o item.
function GripToggle({
  grip,
  onChange,
}: {
  grip: WeaponGrip;
  onChange: (grip: WeaponGrip) => void;
}) {
  const options: { value: WeaponGrip; label: string }[] = [
    { value: "1H", label: "1 Mão"  },
    { value: "2H", label: "2 Mãos" },
  ];

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="mt-2 inline-flex rounded-md border border-line bg-canvas p-0.5 self-start"
      role="group"
      aria-label="Empunhadura"
    >
      {options.map((opt) => {
        const active = grip === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`px-2 py-0.5 text-[9px] font-sans font-semibold uppercase tracking-wider rounded transition-colors ${
              active
                ? "bg-brand text-insetInk shadow-[0_0_8px_rgba(213,33,34,0.35)]"
                : "text-inkSoft hover:text-brand"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Item equipado no slot (draggable para desacolhoar) ───────

function SlottedItemCard({
  item,
  onCustomize,
}: {
  item: CreationItem;
  onCustomize: (instanceId: string) => void;
}) {
  // Perfil de crítico com os critModifier de poder aplicados — o badge mostrava
  // só o valor cru do item, divergindo da margem que a rolagem de ataque usa.
  const derived = useDerivedCharacter();
  const crit = critProfile(item, derived?.resolved.critModifiers ?? []);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.instanceId,
    disabled: useSheetReadOnly(),
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.25 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="cursor-grab active:cursor-grabbing select-none flex-1"
      title="Arraste para a mochila ou clique no slot para desacolhoar"
    >
      <div className="flex items-start justify-between gap-1">
        <p className="text-[11px] font-semibold text-brand leading-tight truncate flex items-center gap-1.5 min-w-0">
          <TierDot tier={item.tier} />
          <span className="truncate">{itemDisplayName(item)}</span>
        </p>
        <CustomizeButton item={item} onCustomize={onCustomize} />
      </div>
      {item.damage && (
        // <div>, não <p>: o DamageBadge tem raiz <div> (com o tooltip dentro),
        // e <div> dentro de <p> é HTML inválido — o parser fecha o <p> sozinho
        // e a hidratação do React quebra.
        <div className="text-[9px] font-sans text-inkSoft mt-0.5 flex items-center gap-1">
          <DamageBadge item={item} crit={crit} />
          {item.damage.replace(/^\S+\s*/, "")}
        </div>
      )}
      {item.defenseBonus !== undefined && item.defenseBonus > 0 && (
        <p className="text-[9px] font-sans text-ok mt-0.5">+{item.defenseBonus} DEF</p>
      )}
      {item.armorPenalty !== undefined && item.armorPenalty > 0 && (
        <p className="text-[9px] font-sans text-pv mt-0.5">−{item.armorPenalty} pen.</p>
      )}
      <TraitBadges traits={item.traits} />
    </div>
  );
}
