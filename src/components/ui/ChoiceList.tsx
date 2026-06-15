"use client";

import { useState } from "react";
import { filterItems } from "../../lib/ui/choiceSearch";

export interface ChoiceListItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
}

export function ChoiceList({
  items,
  selectedId,
  onSelect,
  searchPlaceholder = "buscar…",
  emptyHint = "Nenhum resultado.",
}: {
  items: ChoiceListItem[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  searchPlaceholder?: string;
  emptyHint?: string;
}) {
  const [query, setQuery] = useState("");
  const filtered = filterItems(items, query);

  return (
    <div className="flex flex-col min-h-0 h-full">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg px-3 py-2 text-sm font-sans focus:border-brand focus:outline-none transition-colors mb-2 shrink-0"
      />
      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
        {filtered.map((it) => {
          const isSel = selectedId === it.id;
          return (
            <button
              key={it.id}
              type="button"
              aria-pressed={isSel}
              onClick={() => onSelect(it.id)}
              className={`w-full text-left rounded-xl border px-4 py-3 transition-all duration-150 ${
                isSel
                  ? "bg-canvas border-brand shadow-[0_0_0_1px_#d4a85330]"
                  : "bg-canvas border-line hover:border-brand/50 hover:bg-surface"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-serif font-semibold ${isSel ? "text-brand" : "text-ink"}`}>
                  {it.title}
                </span>
                {isSel && <span className="text-brand text-sm leading-none">✓</span>}
              </div>
              {it.subtitle && (
                <p className="text-[10px] font-sans text-inkSoft mt-0.5 leading-snug line-clamp-2">
                  {it.subtitle}
                </p>
              )}
            </button>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-[11px] font-sans text-inkSoft italic px-1 py-2">{emptyHint}</p>
        )}
      </div>
      <p className="text-[10px] font-sans text-inkSoft text-center pt-1.5 shrink-0">
        {filtered.length} {filtered.length === 1 ? "resultado" : "resultados"}
      </p>
    </div>
  );
}
