"use client";

import type { CreationStepId, StepStatus } from "../../lib/character/creationFlow";

export interface RailEntry {
  id: CreationStepId;
  label: string;
  status: StepStatus;
}

export function CreationRail({
  entries,
  onJump,
}: {
  entries: RailEntry[];
  onJump: (id: CreationStepId, index: number) => void;
}) {
  return (
    <>
      {/* Mobile: compact progress strip in document flow */}
      <div className="md:hidden border-b border-line bg-surface px-4 py-3 flex items-center gap-3">
        <span className="font-sans text-[10px] font-semibold uppercase tracking-widest text-inkSoft shrink-0">
          Criação
        </span>
        <span className="font-serif text-sm font-semibold text-brand truncate">
          {entries.find((e) => e.status === "current")?.label ?? ""}
        </span>
        <div className="ml-auto flex items-center gap-1.5 shrink-0">
          {entries.map((e, i) =>
            e.status === "done" ? (
              <button
                key={e.id}
                type="button"
                aria-label={`Voltar para ${e.label}`}
                onClick={() => onJump(e.id, i)}
                className="flex items-center justify-center p-2 -m-1 rounded-full hover:opacity-70 active:scale-90 transition-all"
              >
                <div className="h-2 w-2 rounded-full bg-ok" />
              </button>
            ) : (
              <div
                key={e.id}
                className={`rounded-full transition-colors ${
                  e.status === "current" ? "h-2.5 w-2.5 bg-brand" : "h-2 w-2 bg-line"
                }`}
              />
            )
          )}
        </div>
      </div>

      {/* Desktop: fixed sidebar */}
      <aside className="hidden md:block fixed left-0 top-0 h-screen w-[210px] border-r border-line bg-surface/95 backdrop-blur px-3 pt-[73px] pb-6 overflow-y-auto z-40">
        <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold px-2 mb-3">
          Criação
        </p>
        <nav className="space-y-0.5">
          {entries.map((e, i) => {
            const clickable = e.status === "done";
            return (
              <button
                key={e.id}
                type="button"
                disabled={!clickable && e.status !== "current"}
                aria-current={e.status === "current" ? "step" : undefined}
                onClick={() => clickable && onJump(e.id, i)}
                className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-sans transition-colors ${
                  e.status === "current"
                    ? "bg-canvas text-brand font-semibold"
                    : e.status === "done"
                    ? "text-ink hover:bg-canvas cursor-pointer"
                    : "text-inkSoft cursor-not-allowed"
                }`}
              >
                <span aria-hidden className="text-xs w-4 text-center shrink-0">
                  {e.status === "done" ? "✓" : e.status === "current" ? "◈" : "○"}
                </span>
                {e.label}
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
