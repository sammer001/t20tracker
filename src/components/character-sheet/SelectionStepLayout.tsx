"use client";

import type { ReactNode } from "react";
import { WizardBackButton } from "./WizardBackButton";

export function SelectionStepLayout({
  stageLabel,
  title,
  characterSummary,
  counter,
  list,
  detail,
  confirm,
  onBack,
}: {
  stageLabel?: string;
  title: string;
  characterSummary?: string;
  counter?: ReactNode;
  list: ReactNode;
  detail: ReactNode;
  confirm: { label: string; disabled: boolean; onConfirm: () => void; helper?: string };
  /** Etapa anterior no trilho — omitir na primeira etapa. Botão só aparece no mobile. */
  onBack?: () => void;
}) {
  return (
    <div className="min-h-screen bg-canvas text-ink font-serif flex flex-col md:h-screen md:overflow-hidden">
      <div className="w-full max-w-5xl mx-auto px-4 pt-8 pb-4 shrink-0">
        {stageLabel && (
          <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1">{stageLabel}</p>
        )}
        <h2 className="text-3xl font-bold text-brand font-serif">{title}</h2>
        {characterSummary && <p className="text-inkSoft font-sans text-sm mt-1">{characterSummary}</p>}
      </div>

      <div className="flex-1 md:min-h-0 w-full max-w-5xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
        <div className="md:min-h-0 md:overflow-hidden flex flex-col">{list}</div>
        <div className="md:min-h-0 md:overflow-y-auto pb-4">
          <div className="bg-surface/40 rounded-xl p-1">{detail}</div>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 shrink-0 border-t border-line bg-surface">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
          <WizardBackButton onBack={onBack} />
          {counter && <div className="shrink-0">{counter}</div>}
          <div className="flex-1 text-right">
            {confirm.disabled && confirm.helper && (
              <span className="text-xs font-sans text-inkSoft mr-3">{confirm.helper}</span>
            )}
          </div>
          <button
            type="button"
            onClick={confirm.onConfirm}
            disabled={confirm.disabled}
            className="py-3 px-8 bg-brand text-surface font-bold rounded-xl font-serif text-base tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark active:scale-[0.99] shrink-0"
          >
            {confirm.label}
          </button>
        </div>
      </div>
    </div>
  );
}
