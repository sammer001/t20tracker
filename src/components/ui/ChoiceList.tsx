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
              className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors duration-150 ${
                isSel
                  ? "bg-surface border-l-2 border-brand text-brand"
                  : "bg-transparent border-l-2 border-transparent text-ink hover:bg-surface"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-sans font-semibold ${isSel ? "text-brand" : "text-ink"}`}>
                  {it.title}
                </span>
                {it.badge ? (
                  <span className="text-[9px] font-sans uppercase tracking-wider text-inkSoft border border-line rounded px-1.5 py-0.5 shrink-0">
                    {it.badge}
                  </span>
                ) : isSel ? (
                  <span className="text-brand text-sm leading-none">✓</span>
                ) : null}
              </div>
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
