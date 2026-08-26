"use client";

import { Caravan, Dog, PawPrint, type LucideIcon } from "lucide-react";
import { useCharacterStore } from "../../store/character-store";
import { EQUIP_SLOT_LABEL, itemDisplayName } from "../../lib/constants/items";
import type { EquipSlot } from "../../lib/constants/items";

// ─── Slots especiais (não fazem parte do paper-doll corporal) ─────────────────
const SPECIAL_SLOTS = ["companion", "mount", "vehicle"] as const;
type SpecialSlot = (typeof SPECIAL_SLOTS)[number];

// Ícone do slot vazio. `Caravan` é literalmente o conteúdo do slot (carroça,
// carruagem). Para Montaria o lucide não tem cavalo — `PawPrint` fica como
// "animal de montaria" genérico; o rótulo acima do ícone já diz qual é o slot.
const PLACEHOLDER: Record<SpecialSlot, LucideIcon> = {
  companion: Dog,
  mount:     PawPrint,
  vehicle:   Caravan,
};

// ─── Componente principal ─────────────────────────────────────────────────────
export function CompanionSlots() {
  const equipped = useCharacterStore((s) => s.equippedItems);
  const storage  = useCharacterStore((s) => s.vehicleStorage);

  return (
    <section className="rounded-xl border border-line bg-canvas p-5">
      <h3 className="font-serif text-lg font-bold text-brand mb-3">
        Aliados &amp; Veículos
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {SPECIAL_SLOTS.map((slot) => {
          const item = equipped[slot as EquipSlot];
          const Placeholder = PLACEHOLDER[slot];
          return (
            <div
              key={slot}
              className="rounded-lg border border-line bg-surface p-3"
            >
              {/* Label do slot */}
              <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1">
                {EQUIP_SLOT_LABEL[slot as EquipSlot]}
              </p>

              {item ? (
                <div>
                  <p className="font-serif text-sm font-semibold text-ink leading-tight">
                    {itemDisplayName(item)}
                  </p>
                  {item.cargoCapacity != null ? (
                    <CargoPanel
                      items={storage[item.instanceId] ?? []}
                      capacity={item.cargoCapacity}
                    />
                  ) : null}
                </div>
              ) : (
                <Placeholder
                  className="w-6 h-6 mt-1 text-inkSoft opacity-40"
                  strokeWidth={1.5}
                  aria-hidden
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ─── Painel de carga por instância ───────────────────────────────────────────
function CargoPanel({
  items,
  capacity,
}: {
  items: { name: string; spaces?: number }[];
  capacity: number;
}) {
  const used = items.reduce((sum, i) => sum + (i.spaces ?? 1), 0);
  const available = capacity - used;
  const over = available < 0;

  return (
    <div className="mt-2">
      <p
        className={`text-[10px] font-sans ${
          over ? "text-alert2" : available === 0 ? "text-alert1" : "text-inkSoft"
        }`}
      >
        Carga: {used} / {capacity} espaços
        {over && (
          <span className="ml-1 font-semibold uppercase tracking-wider">
            (sobrecarga)
          </span>
        )}
      </p>
      {items.length > 0 && (
        <ul className="mt-1 space-y-0.5">
          {items.map((i, idx) => (
            <li
              key={`${i.name}-${idx}`}
              className="text-[11px] font-sans text-ink"
            >
              {itemDisplayName(i)}
              {i.spaces != null && i.spaces !== 1 ? (
                <span className="text-inkSoft ml-1">({i.spaces} esp.)</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
