"use client";

import { useEffect, useRef, useState } from "react";

// Formula de dano crítico: multiplica a quantidade de cada dado (ex.: "1d6/1d8" ×2 -> "2d6/2d8").
function critDamage(damage: string, mult: number): string {
  return damage.replace(/(\d+)d(\d+)/g, (_, qty, sides) => `${Number(qty) * mult}d${sides}`);
}

export function DamageBadge({
  item,
  crit,
}: {
  item: { damage?: string; critMargin?: number; critMultiplier?: number };
  // Perfil de crítico já resolvido (item + critModifier de poder). Sem ele o
  // badge cai no perfil cru do item — é o caso da criação, onde ainda não há
  // poder nenhum. Ver engine/weaponBonuses.ts::critProfile.
  crit?: { margin: number; multiplier: number };
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: PointerEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  if (!item.damage) return null;

  const margin = crit?.margin ?? item.critMargin ?? 20;
  const mult = crit?.multiplier ?? item.critMultiplier ?? 2;
  const diceOnly = item.damage.split(" ")[0];

  return (
    <div ref={ref} className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Dano ${item.damage}. Ver detalhes de crítico`}
        className="px-1.5 py-0.5 text-[9px] font-sans font-semibold rounded bg-surface2 border border-line text-pmInk hover:border-brand/50 transition-colors"
      >
        {diceOnly}
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute z-20 bottom-full left-0 mb-1 w-max max-w-[200px] rounded-lg border border-line bg-surface shadow-lg px-2.5 py-1.5 text-[10px] font-sans text-ink space-y-0.5"
        >
          <p>
            Crítico: <span className="font-semibold">{margin}-20 / ×{mult}</span>
          </p>
          <p>
            Dano Crítico: <span className="font-semibold">{critDamage(item.damage, mult)}</span>
          </p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-1 text-inkSoft hover:text-brand text-[9px] underline"
          >
            Fechar
          </button>
        </div>
      )}
    </div>
  );
}
