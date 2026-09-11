"use client";

import { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Lock, Pencil, Trash2, Undo2 } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import {
  CATEGORY_LABEL,
  EQUIP_SLOT_LABEL,
  TIER_META,
  itemDisplayName,
  itemDisplayDescription,
  isReskinned,
} from "../../lib/constants/items";
import { useSheetReadOnly } from "./sheetMode";
import { DamageBadge } from "../ui/DamageBadge";
import { CompanionSlots } from "../inventory/CompanionSlots";
import { ItemCustomizeDialog } from "./ItemCustomizeDialog";
import { AddBackpackItemButton } from "./BackpackEditor";
import { usePersistCreation } from "./usePersistCreation";
import { TibaresWallet } from "./TibaresWallet";
import { critProfile } from "../../lib/engine/weaponBonuses";
import type {
  CreationItem,
  EquipSlot,
  ItemCategory,
  ItemKind,
  ItemTier,
  WeaponGrip,
} from "../../lib/constants/items";
import { getTraits } from "../../lib/constants/itemTraits";

// ─── Paper doll layout: 3 colunas × 4 linhas ─────────────────
// null = célula vazia (espaçador visual). Sem slot "acessório": focos vão para
// a mão secundária; anéis e colar têm slots TIPADOS próprios. Sem slot de
// escudo próprio: escudo entra na mão secundária, junto de armas leves/focos
// (senão dava pra equipar arma 1M + arma leve + escudo ao mesmo tempo).
const BODY_GRID: (EquipSlot | null)[][] = [
  ["colar",        "head", null     ],
  ["mainHand",     "body", "offHand"],
  ["rangedWeapon", "feet", null     ],
  ["anel1",        null,   "anel2"  ],
];

// ─── Aceitação por slot (DECLARATIVA) ─────────────────────────
// Cada slot declara O QUE aceita — por equipSlot natural, categoria, kind
// (slots tipados) e/ou trait. A validação do drop lê isto; nada hardcoded por
// item. `twoHandBlocks` = indisponível quando a mão principal está em 2 mãos.
interface SlotAccept {
  equipSlot?: EquipSlot;       // casa com item.equipSlot (head/body/feet/mainHand)
  categories?: ItemCategory[]; // casa com item.category (escudo)
  kinds?: ItemKind[];          // slots tipados (anel ↔ ring, colar ↔ necklace)
  traits?: string[];           // aceita se o item tiver QUALQUER um destes traits
  twoHandBlocks?: boolean;
}

const SLOT_ACCEPT: Record<Exclude<EquipSlot, "none">, SlotAccept> = {
  head:         { equipSlot: "head" },
  body:         { equipSlot: "body" },
  feet:         { equipSlot: "feet" },
  mainHand:     { equipSlot: "mainHand" },
  rangedWeapon: { traits: ["distancia"] },
  // Mão secundária: arma leve OU escudo OU foco empunhável (símbolo/grimório…).
  // Só cabe UM dos três por vez — é o que impede empunhar arma leve + escudo juntos.
  offHand:      { traits: ["leve", "foco"], categories: ["shield"], twoHandBlocks: true },
  colar:        { kinds: ["necklace"] },
  anel1:        { kinds: ["ring"] },
  anel2:        { kinds: ["ring"] },
  companion:    { equipSlot: "companion" },
  mount:        { equipSlot: "mount" },
  vehicle:      { equipSlot: "vehicle" },
};

// ─── Regra de compatibilidade de slot (lê SLOT_ACCEPT) ────────
function isCompatibleWithSlot(
  item: CreationItem,
  slot: EquipSlot,
  twoHandBlocked: boolean
): boolean {
  if (slot === "none") return false;
  const rule = SLOT_ACCEPT[slot];
  if (rule.twoHandBlocks && twoHandBlocked) return false;
  if (rule.equipSlot && item.equipSlot === rule.equipSlot) return true;
  if (rule.categories?.includes(item.category)) return true;
  if (rule.kinds && item.kind && rule.kinds.includes(item.kind)) return true;
  if (rule.traits?.some((t) => item.traits?.includes(t))) return true;
  return false;
}

// Ordem de preferência de slots para o clique (1º livre e compatível vence).
function preferredSlots(item: CreationItem): EquipSlot[] {
  if (item.traits?.includes("distancia")) return ["rangedWeapon"];
  if (item.category === "shield")          return ["offHand"];
  if (item.kind === "ring")                return ["anel1", "anel2"];
  if (item.kind === "necklace")            return ["colar"];
  const out: EquipSlot[] = [];
  if (item.equipSlot !== "none") out.push(item.equipSlot); // natural primeiro
  // arma leve e focos também cabem na mão secundária
  if (item.traits?.includes("leve") || item.traits?.includes("foco")) out.push("offHand");
  return out;
}

// ─── Slot escolhido por um toque na mochila ───────────────────
// 1º slot livre e compatível; se TODOS os compatíveis estiverem ocupados,
// devolve o 1º da ordem de preferência — o toque então TROCA o que está
// equipado. Sem esse fallback, tocar numa arma com a mão cheia não fazia
// nada, e o drag (pouco confiável no toque) virava o único jeito de trocar.
// null = item não equipável em lugar nenhum.
export function slotForClick(
  item: CreationItem,
  equipped: Partial<Record<EquipSlot, CreationItem>>,
  twoHandBlocked: boolean
): EquipSlot | null {
  if (item.equipSlot === "none") return null;
  const compativeis = preferredSlots(item).filter((slot) =>
    isCompatibleWithSlot(item, slot, twoHandBlocked)
  );
  return compativeis.find((slot) => !equipped[slot]) ?? compativeis[0] ?? null;
}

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

// ─── Slot Droppable ───────────────────────────────────────────

function SlotDropZone({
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
                ? "bg-brand text-surface shadow-[0_0_8px_rgba(213,33,34,0.35)]"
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

// ─── Mochila Droppable ────────────────────────────────────────

function BackpackZone({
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
function CustomizeButton({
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

// ─── Nome + descrição em popover ──────────────────────────────
// A descrição do item não tinha onde aparecer na ficha; sem isso o
// customDescription seria invisível. Mesmo padrão de tooltip das traits.
// O item reskinado ganha um asterisco discreto e mostra o nome de catálogo
// no popover — senão não dá pra saber o que a "Lâmina do Vovô" é de verdade.
function DescriptionPopover({ item }: { item: CreationItem }) {
  const [open, setOpen] = useState(false);
  const descricao = itemDisplayDescription(item);
  const reskinado = isReskinned(item);

  if (!descricao && !reskinado) {
    return <span className="truncate">{itemDisplayName(item)}</span>;
  }

  return (
    <span
      className="relative inline-flex min-w-0"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        setOpen((v) => !v);
      }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <span className="truncate cursor-help">
        {itemDisplayName(item)}
        {reskinado && <span className="text-brand" title="Item customizado"> *</span>}
      </span>

      <AnimatePresence>
        {open && (
          <motion.span
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="absolute z-50 bottom-full left-0 mb-2 w-56 block pointer-events-none
                       rounded-lg border border-line bg-surface shadow-xl shadow-ink/10 p-2.5"
          >
            <span className="block text-[11px] font-serif font-bold text-brand mb-0.5">
              {itemDisplayName(item)}
            </span>
            {reskinado && (
              <span className="block text-[9px] font-sans italic text-inkSoft mb-1">
                Customizado · original: {item.name}
              </span>
            )}
            {descricao && (
              <span className="block text-[10px] font-sans text-inkSoft leading-relaxed">
                {descricao}
              </span>
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

// ─── Badges de Traits (com tooltip Framer Motion) ─────────────
// Cruza os IDs com o dicionário e renderiza tags minimalistas; no hover,
// um tooltip de vidro flutua (absolute z-50) explicando a regra da trait.
function TraitBadges({ traits }: { traits?: string[] }) {
  const list = getTraits(traits);
  const [hovered, setHovered] = useState<string | null>(null);
  if (list.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {list.map((t) => (
        <span
          key={t.id}
          className="relative inline-flex"
          // Impede que interagir com a badge inicie o drag ou (des)equipe o item.
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onMouseEnter={() => setHovered(t.id)}
          onMouseLeave={() => setHovered((h) => (h === t.id ? null : h))}
        >
          <span className="inline-flex items-center rounded-md border border-line bg-surface2 px-1.5 py-[1px] text-[9px] font-sans text-inkSoft cursor-help">
            {t.name}
          </span>

          <AnimatePresence>
            {hovered === t.id && (
              <motion.div
                initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-52 pointer-events-none
                           rounded-lg border border-line bg-surface
                           shadow-xl shadow-ink/10 p-2.5"
              >
                {/* Seta de vidro apontando para a badge */}
                <span
                  aria-hidden
                  className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-surface"
                />
                <p className="text-[11px] font-serif font-bold text-brand mb-0.5">{t.name}</p>
                <p className="text-[10px] font-sans text-inkSoft leading-relaxed">
                  {t.description}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </span>
      ))}
    </div>
  );
}

// ─── Resumo de carga (espaços usados / disponíveis) ───────────
// Mostra "usados de máximo" + os espaços DISPONÍVEIS em destaque. No limite
// (zero) usa alert1 (laranja); sobrecarregado (negativo) usa alert2 (vermelho).
// Tokens literais (sem interpolação) p/ o scanner do Tailwind.
function LoadSummary({
  used,
  max,
  className,
}: {
  used: number;
  max: number;
  className?: string;
}) {
  const available = max - used;
  const over = available < 0;     // sobrecarga real (usados > máximo)
  const tight = available <= 0;   // zero ou negativo → destaque de alerta
  const pct = max > 0 ? Math.min(100, (used / max) * 100) : 0;

  const tone = over
    ? { border: "border-alert2/50", bg: "bg-alert2/10", text: "text-alert2", bar: "bg-alert2" }
    : available === 0
    ? { border: "border-alert1/50", bg: "bg-alert1/10", text: "text-alert1", bar: "bg-alert1" }
    : { border: "border-line",      bg: "bg-canvas",     text: "text-pmInk",  bar: "bg-pm"     };

  return (
    <div className={`rounded-lg border px-3 py-2 ${tone.border} ${tone.bg} ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-2 text-[11px] font-sans">
        <span className="text-inkSoft">
          <span className="font-semibold text-ink tabular-nums">{used}</span> de{" "}
          <span className="tabular-nums">{max}</span> espaços usados
        </span>
        <span className={`font-bold tabular-nums ${tone.text}`}>
          {available} {Math.abs(available) === 1 ? "disponível" : "disponíveis"}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-surface2 overflow-hidden">
        <div
          className={`h-full rounded-full motion-safe:transition-all motion-safe:duration-500 ${tone.bar}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {tight && (
        <p className={`mt-1 text-[9px] font-sans font-semibold uppercase tracking-wider ${tone.text}`}>
          {over ? "Sobrecarregado" : "Sem espaço livre"}
        </p>
      )}
    </div>
  );
}

// ─── Ponto de raridade (color-coding discreto por tier) ───────
// Um ponto de cor antes do nome — sutil, não pinta o card inteiro.
function TierDot({ tier }: { tier?: ItemTier }) {
  if (!tier) return null;
  const meta = TIER_META[tier];
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full shrink-0 ${meta.dot}`}
      title={`Raridade: ${meta.label}`}
      aria-label={`Raridade ${meta.label}`}
    />
  );
}

// ─── Ghost durante o arraste ──────────────────────────────────

function DragGhost({ item }: { item: CreationItem }) {
  return (
    <div className="bg-surface border border-brand rounded-xl px-3 py-2.5 shadow-2xl shadow-black/70 rotate-2 w-48 pointer-events-none">
      <p className="text-sm text-brand font-semibold">{itemDisplayName(item)}</p>
      <p className="text-[9px] font-sans text-inkSoft">
        {CATEGORY_LABEL[item.category]}
        {item.equipSlot !== "none" ? ` · ${EQUIP_SLOT_LABEL[item.equipSlot]}` : " · mochila"}
      </p>
    </div>
  );
}
