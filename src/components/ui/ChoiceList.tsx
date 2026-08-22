"use client";

import { useState } from "react";
import { filterItems } from "../../lib/ui/choiceSearch";

export interface ChoiceListItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  // Agrupa o item sob um cabeçalho recolhível (ex.: nome do suplemento).
  // Itens sem `group` caem num grupo implícito sem cabeçalho (comportamento
  // antigo, plano).
  group?: string;
}

// Grupo sem conteúdo ainda (ex.: um suplemento anunciado mas não implementado).
// Renderiza como uma seção desabilitada com a nota no lugar da lista.
export interface ChoiceListPlaceholderGroup {
  label: string;
  note: string;
}

function GroupSection({
  label,
  count,
  defaultOpen,
  children,
}: {
  label: string;
  count: number;
  defaultOpen: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={defaultOpen} className="group/section">
      <summary className="cursor-pointer select-none list-none flex items-center gap-2 py-1.5 px-1 text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold hover:text-ink transition-colors">
        <span className="inline-block transition-transform group-open/section:rotate-90">▸</span>
        {label}
        <span className="text-inkSoft/70 font-normal normal-case tracking-normal">({count})</span>
      </summary>
      <div className="space-y-2 pb-2">{children}</div>
    </details>
  );
}

export function ChoiceList({
  items,
  selectedId,
  onSelect,
  searchPlaceholder = "buscar…",
  emptyHint = "Nenhum resultado.",
  groupOrder,
  placeholderGroups = [],
}: {
  items: ChoiceListItem[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  searchPlaceholder?: string;
  emptyHint?: string;
  // Ordem de exibição dos grupos (grupos fora da lista aparecem depois, na
  // ordem em que apareceram em `items`).
  groupOrder?: string[];
  // Seções sem itens ainda — mostradas ao final, sempre recolhidas.
  placeholderGroups?: ChoiceListPlaceholderGroup[];
}) {
  const [query, setQuery] = useState("");
  const filtered = filterItems(items, query);

  const hasGroups = items.some((it) => it.group);

  function renderButton(it: ChoiceListItem) {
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
  }

  let body: React.ReactNode;

  if (!hasGroups) {
    body = (
      <div className="space-y-2">
        {filtered.map(renderButton)}
        {filtered.length === 0 && (
          <p className="text-[11px] font-sans text-inkSoft italic px-1 py-2">{emptyHint}</p>
        )}
      </div>
    );
  } else {
    const groups = new Map<string, ChoiceListItem[]>();
    for (const it of filtered) {
      const key = it.group ?? "";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(it);
    }
    const order = [
      ...(groupOrder ?? []),
      ...[...groups.keys()].filter((g) => !groupOrder?.includes(g)),
    ];

    body = (
      <div className="space-y-1">
        {order.map((g) => {
          const groupItems = groups.get(g);
          if (!groupItems || groupItems.length === 0) return null;
          return (
            <GroupSection key={g || "—"} label={g || "Outros"} count={groupItems.length} defaultOpen>
              {groupItems.map(renderButton)}
            </GroupSection>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-[11px] font-sans text-inkSoft italic px-1 py-2">{emptyHint}</p>
        )}
        {placeholderGroups.map((pg) => (
          <details key={pg.label} className="group/section">
            <summary className="cursor-pointer select-none list-none flex items-center gap-2 py-1.5 px-1 text-[10px] uppercase tracking-widest text-inkSoft/60 font-sans font-semibold">
              <span className="inline-block transition-transform group-open/section:rotate-90">▸</span>
              {pg.label}
              <span className="normal-case tracking-normal font-normal">(em breve)</span>
            </summary>
            <p className="text-[11px] font-sans text-inkSoft italic px-3 py-2">{pg.note}</p>
          </details>
        ))}
      </div>
    );
  }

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
      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">{body}</div>
      <p className="text-[10px] font-sans text-inkSoft text-center pt-1.5 shrink-0">
        {filtered.length} {filtered.length === 1 ? "resultado" : "resultados"}
      </p>
    </div>
  );
}
