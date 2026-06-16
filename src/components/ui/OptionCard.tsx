"use client";

import type { OptionVM } from "../../lib/ui/pickerOptions";

const TONE_CLS: Record<NonNullable<OptionVM["typeTag"]>["tone"], string> = {
  skill: "text-pmInk border-pmInk",
  power: "text-ok border-ok",
  item: "text-inkSoft border-line",
};

export function OptionCard({ vm, onClick }: { vm: OptionVM; onClick?: () => void }) {
  const disabled = vm.state === "lockedLimit" || vm.state === "alreadyOwned";
  const selected = vm.state === "selected";

  const containerCls = selected
    ? "bg-surface2 border-pmInk shadow-[0_0_0_1px_#6b5fd430] cursor-pointer"
    : disabled
    ? "bg-canvas border-line opacity-60 cursor-not-allowed"
    : "bg-canvas border-line hover:border-brand hover:bg-surface cursor-pointer";

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={() => !disabled && onClick?.()}
      className={`w-full text-left rounded-xl border px-4 py-3 transition-all duration-150 ${containerCls}`}
    >
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`text-sm leading-none shrink-0 ${selected ? "text-pmInk" : "text-inkSoft"}`}>
          {selected ? "✓" : disabled ? "⊘" : "○"}
        </span>
        <span className={`text-sm font-serif font-semibold ${selected ? "text-pmInk" : disabled ? "text-inkSoft" : "text-ink"}`}>
          {vm.title}
        </span>
        <div className="ml-auto flex items-center gap-1.5 shrink-0">
          {selected && vm.inactive && (
            <span className="text-[8px] font-sans uppercase tracking-wider text-inkSoft border border-line rounded px-1.5 py-0.5">
              inativo
            </span>
          )}
          {vm.typeTag && (
            <span className={`text-[8px] font-sans uppercase tracking-wider px-1.5 py-0.5 rounded border ${TONE_CLS[vm.typeTag.tone]}`}>
              {vm.typeTag.label}
            </span>
          )}
        </div>
      </div>
      {vm.description && (
        <p className={`text-[10px] font-sans leading-snug mt-1 ${selected ? "text-pmInk" : "text-inkSoft"}`}>
          {vm.description}
        </p>
      )}
      {vm.reason && (
        <span className="inline-block text-[9px] font-sans text-pv mt-1.5 bg-surface2 rounded px-1.5 py-0.5">
          {vm.reason}
        </span>
      )}
    </button>
  );
}
