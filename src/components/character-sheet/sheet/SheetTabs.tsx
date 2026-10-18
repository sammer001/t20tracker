"use client";

// Abas da ficha e a medida do topo grudado (a faixa de vitais + abas fica
// sticky logo abaixo da SiteNav).

import { useEffect, useState, useSyncExternalStore } from "react";

// ─── Tipos e utilitários locais ───────────────────────────

export type SheetTab = "overview" | "skills" | "grimoire" | "powers" | "inventory";

// A SiteNav do layout é `sticky top-0 z-50`. Uma segunda faixa sticky em
// top-0 pararia ATRÁS dela (fundo translúcido, z menor), então medimos a
// altura real da nav em vez de chutar um valor — ela muda entre desktop,
// celular e com o menu mobile aberto.
export function useStickyTopOffset(): number {
  const [top, setTop] = useState(0);
  useEffect(() => {
    const nav = document.querySelector("nav");
    if (!nav) return;
    const medir = () => setTop(nav.getBoundingClientRect().height);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(nav);
    return () => ro.disconnect();
  }, []);
  return top;
}

// No PC (lg+) a Visão geral tem largura de sobra: o inventário entra nela e as
// magias ganham uma coluna ao lado. Abaixo disso segue tudo em abas.
const DESKTOP_QUERY = "(min-width: 1024px)";

function assinarDesktop(onChange: () => void) {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    assinarDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false,
  );
}

// ─── Barra de abas ────────────────────────────────────────

// Uma aba por SUBSTANTIVO do jogo. Antes eram três, e duas viravam gaveta de
// bagunça: "Visão geral" juntava vitais + atributos + combate + proficiências
// + marcos + o equipamento inteiro, e "Magias & Poderes" misturava o que o
// personagem É (raça, classe, origem, devoção) com o que ele CONJURA.
const SHEET_TABS: { id: SheetTab; label: string }[] = [
  { id: "overview",  label: "Visão geral" },
  { id: "skills",    label: "Perícias" },
  { id: "grimoire",  label: "Grimório" },
  { id: "powers",    label: "Poderes" },
  { id: "inventory", label: "Inventário" },
];

export function SheetTabs({
  active,
  onChange,
  hidden = [],
}: {
  active: SheetTab;
  onChange: (t: SheetTab) => void;
  hidden?: SheetTab[];
}) {
  return (
    <div
      role="tablist"
      aria-label="Seções da ficha"
      className="flex gap-1 border-b border-line overflow-x-auto -mx-1 px-1"
    >
      {SHEET_TABS.filter((t) => !hidden.includes(t.id)).map((t) => {
        const isActive = active === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.id)}
            className={`relative shrink-0 px-4 py-2.5 text-sm font-sans font-semibold whitespace-nowrap transition-colors ${
              isActive ? "text-brand" : "text-inkSoft hover:text-ink"
            }`}
          >
            {t.label}
            {isActive && (
              <span
                aria-hidden
                className="absolute left-3 right-3 -bottom-px h-0.5 rounded-full bg-brand"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
