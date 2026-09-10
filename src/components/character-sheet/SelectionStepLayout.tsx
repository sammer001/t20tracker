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

      {/* Rodapé grudado na borda de baixo enquanto houver página para rolar.
          z-30 (era z-10) para o botão primário não sumir atrás de um popover
          de detalhe, que abre em z-50 dentro de uma raiz z-30.
          pb com safe-area: sem isso o botão fica embaixo da barra do Safari. */}
      <div className="sticky bottom-0 z-30 shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        {/* flex-wrap + helper de largura total no mobile: com tudo numa linha
            só, "Voltar + texto de ajuda + Confirmar" não cabia em 390px e o
            botão era empurrado para fora da tela (o texto, em `flex-1`, não
            encolhe abaixo do próprio conteúdo). */}
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <WizardBackButton onBack={onBack} />
          {counter && <div className="shrink-0">{counter}</div>}
          {confirm.disabled && confirm.helper && (
            <span className="order-first w-full text-xs font-sans text-inkSoft sm:order-none sm:w-auto sm:flex-1 sm:min-w-0 sm:text-right">
              {confirm.helper}
            </span>
          )}
          <button
            type="button"
            onClick={confirm.onConfirm}
            disabled={confirm.disabled}
            // No mobile o botão ocupa a linha inteira. Antes, "Voltar +
            // contador + Confirmar" na mesma linha punha a borda direita do
            // botão em 594px num viewport de 380 — e, como o container não
            // rola na horizontal, ele ficava simplesmente inalcançável.
            className="order-last w-full sm:order-none sm:w-auto sm:ml-auto shrink-0 py-3 px-6 sm:px-8 bg-brand text-surface font-bold rounded-xl font-serif text-base tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark active:scale-[0.99]"
          >
            {confirm.label}
          </button>
        </div>
      </div>
    </div>
  );
}
