"use client";

import { Check } from "lucide-react";
import type { CreationStepId, StepStatus } from "../../lib/character/creationFlow";

export interface RailEntry {
  id: CreationStepId;
  label: string;
  status: StepStatus;
}

// Marcador numerado do passo: feito = check verde (clicável pra voltar),
// atual = número no vermelho da marca, futuro = número apagado.
function Marcador({ status, n }: { status: StepStatus; n: number }) {
  if (status === "done")
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ok/15 text-ok">
        <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
      </span>
    );
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
        status === "current" ? "bg-brand text-insetInk" : "border border-line text-inkSoft"
      }`}
    >
      {n}
    </span>
  );
}

export function CreationRail({
  entries,
  onJump,
}: {
  entries: RailEntry[];
  onJump: (id: CreationStepId, index: number) => void;
}) {
  const atual = entries.findIndex((e) => e.status === "current");
  const total = entries.length;

  return (
    <>
      {/* Celular: faixa de progresso no fluxo do documento. "Passo 3 de 9" +
          barra segmentada; os segmentos feitos voltam pro passo. */}
      <div className="border-b border-line bg-surface px-4 py-3 font-sans md:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate font-serif text-base font-bold text-ink">{entries[atual]?.label ?? ""}</span>
          <span className="shrink-0 text-xs text-inkSoft tabular-nums">
            Passo {atual + 1} de {total}
          </span>
        </div>
        <div className="mt-2 flex gap-1">
          {entries.map((e, i) =>
            e.status === "done" ? (
              <button
                key={e.id}
                type="button"
                aria-label={`Voltar para ${e.label}`}
                onClick={() => onJump(e.id, i)}
                className="h-1.5 flex-1 rounded-full bg-ok transition-opacity hover:opacity-70"
              />
            ) : (
              <span
                key={e.id}
                aria-hidden
                className={`h-1.5 flex-1 rounded-full ${e.status === "current" ? "bg-brand" : "bg-line"}`}
              />
            )
          )}
        </div>
      </div>

      {/* Desktop: trilho lateral fixo, abaixo do menu do site. */}
      <aside
        style={{ top: "var(--topo-fixo, 4rem)", height: "calc(100vh - var(--topo-fixo, 4rem))" }}
        className="fixed left-0 z-40 hidden w-[220px] overflow-y-auto border-r border-line bg-surface/95 px-3 pb-6 pt-8 font-sans backdrop-blur md:block"
      >
        <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Criar herói</p>
        <p className="mb-5 px-2 text-xs text-inkSoft tabular-nums">
          Passo {atual + 1} de {total}
        </p>
        <nav className="space-y-0.5" aria-label="Passos da criação">
          {entries.map((e, i) => {
            const clickable = e.status === "done";
            return (
              <button
                key={e.id}
                type="button"
                disabled={!clickable && e.status !== "current"}
                aria-current={e.status === "current" ? "step" : undefined}
                onClick={() => clickable && onJump(e.id, i)}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm transition-colors ${
                  e.status === "current"
                    ? "bg-canvas font-semibold text-ink"
                    : e.status === "done"
                    ? "cursor-pointer text-ink hover:bg-canvas"
                    : "cursor-not-allowed text-inkSoft"
                }`}
              >
                <Marcador status={e.status} n={i + 1} />
                {e.label}
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
