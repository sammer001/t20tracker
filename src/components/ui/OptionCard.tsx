"use client";

import type { OptionVM } from "../../lib/ui/pickerOptions";

const TONE_CLS: Record<NonNullable<OptionVM["typeTag"]>["tone"], string> = {
  skill: "text-pmInk border-pmInk",
  power: "text-ok border-ok",
  item: "text-inkSoft border-line",
  spell: "text-accentPurple border-accentPurple",
};

export function OptionCard({ vm, onClick }: { vm: OptionVM; onClick?: () => void }) {
  const disabled =
    vm.state === "lockedLimit" ||
    vm.state === "alreadyOwned" ||
    vm.state === "lockedPrereq";
  const selected = vm.state === "selected";

  const containerCls = selected
    ? "bg-brand/5 border-l-2 border-brand cursor-pointer"
    : disabled
    ? "bg-transparent border-l-2 border-transparent opacity-50 cursor-not-allowed"
    : "bg-transparent border-l-2 border-transparent hover:bg-surface cursor-pointer";

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={() => !disabled && onClick?.()}
      className={`w-full text-left rounded-lg px-4 py-3 transition-colors duration-150 ${containerCls}`}
    >
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`text-sm leading-none shrink-0 ${selected ? "text-brand" : "text-inkSoft"}`}>
          {selected ? "✓" : disabled ? "⊘" : "○"}
        </span>
        <span className={`text-sm font-sans font-semibold ${selected ? "text-brand" : disabled ? "text-inkSoft" : "text-ink"}`}>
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
        <p className="mt-1 font-sans text-[11px] leading-snug text-inkSoft">
          {vm.description}
        </p>
      )}
      {/* Requisitos aparecem SEMPRE que o poder tiver algum — travado ou não.
          Antes, um card bloqueado só dizia "pré-requisitos não cumpridos", sem
          nunca contar quais. */}
      {vm.requirements && vm.requirements.length > 0 && (
        <p className="mt-1 font-sans text-[10px] leading-snug text-inkSoft">
          <span className="uppercase tracking-wider">requer</span> {vm.requirements.join(" · ")}
        </p>
      )}
      {vm.reason && (
        <span className="mt-1.5 inline-block rounded bg-surface2 px-1.5 py-0.5 font-sans text-[10px] text-pv dark:text-alert2">
          {vm.reason}
        </span>
      )}
    </button>
  );
}
