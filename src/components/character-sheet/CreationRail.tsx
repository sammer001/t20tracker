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
    <aside className="fixed left-0 top-0 h-screen w-[210px] border-r border-line bg-surface/95 backdrop-blur px-3 py-6 overflow-y-auto z-40">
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
                  : "text-inkSoft/50 cursor-not-allowed"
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
  );
}
