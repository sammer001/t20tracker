"use client";

import { useMemo, useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../lib/engine/character";
import { CREATION_ITEMS } from "../../lib/constants/items";
import { ALL_POWERS } from "../../lib/data/powers";
import { SKILL_BY_NAME } from "../../lib/constants/skills";
import type { QueryCatalogs } from "../../lib/engine/queryResolver";
import { shouldPickerHandle } from "../../lib/engine/claimedChoices";
import { buildPickerOptions } from "../../lib/ui/pickerOptions";
import { matchesQuery } from "../../lib/ui/choiceSearch";
import { SelectionDrawer } from "../ui/SelectionDrawer";
import { OptionCard } from "../ui/OptionCard";
import type { Grant } from "../../types/grants";

const CATALOGS: QueryCatalogs = { items: CREATION_ITEMS as never, powers: ALL_POWERS, skills: SKILL_BY_NAME };

export function PendingChoicesDrawer() {
  const derived = useDerivedCharacter();
  const resolveChoice = useCharacterStore((s) => s.resolveChoice);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const pending = useMemo(
    () => (derived?.pendingChoices ?? []).filter(shouldPickerHandle),
    [derived]
  );

  const current = pending[0] ?? null;

  // Hooks before early return — guarded by current nullcheck
  const allVms = useMemo(
    () => (current ? buildPickerOptions(current, CATALOGS, selectedIds) : []),
    [current, selectedIds]
  );
  const vms = useMemo(
    () => allVms.filter((v) => v.state === "selected" || matchesQuery(v.title, query)),
    [allVms, query]
  );

  if (!current) return null;

  const complete = selectedIds.length === current.pick;

  function handleClose() {
    setQuery("");
    setSelectedIds([]);
    setOpen(false);
  }

  function toggle(id: string) {
    setSelectedIds((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (cur.length >= current!.pick) return cur;
      return [...cur, id];
    });
  }

  function confirm() {
    const grants: Grant[] = selectedIds
      .map((id) => allVms.find((v) => v.id === id)?.grant)
      .filter((g): g is Grant => !!g);
    resolveChoice(current!.choiceId, grants);
    setSelectedIds([]);
    setQuery("");
    setOpen(false);
  }

  const queueSuffix = pending.length > 1 ? ` (1 de ${pending.length})` : "";
  const title = `Escolha ${current.pick === 1 ? "1 opção" : `${current.pick} opções`}${queueSuffix}`;

  return (
    <>
      {/* FAB com ping indicator de urgência */}
      <div className="fixed bottom-4 right-4 z-50">
        <span className="absolute -top-1 -right-1 flex h-3 w-3 z-10">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-50" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-brand" />
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-brand bg-surface/95 backdrop-blur px-4 py-2.5 text-sm font-sans font-semibold text-brand shadow-lg transition-colors hover:bg-surface2"
        >
          <span aria-hidden>◈</span>
          {pending.length} escolha{pending.length !== 1 ? "s" : ""} pendente{pending.length !== 1 ? "s" : ""}
        </button>
      </div>

      <SelectionDrawer
        open={open}
        onClose={handleClose}
        title={title}
        footer={
          <button
            type="button"
            onClick={confirm}
            disabled={!complete}
            className="w-full py-2.5 bg-brand text-surface font-bold rounded-xl font-serif text-sm tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark"
          >
            {complete ? "Confirmar" : `Faltam ${current.pick - selectedIds.length}`}
          </button>
        }
      >
        {/* Step dots — fila de choices pendentes */}
        {pending.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 mb-4">
            {pending.map((_, i) => (
              <span
                key={i}
                className={`rounded-full transition-all duration-300 ${
                  i === 0 ? "w-4 h-1.5 bg-brand" : "w-1.5 h-1.5 bg-line"
                }`}
              />
            ))}
          </div>
        )}

        {/* Search com glyph prefix */}
        <div className="relative mb-3">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-inkSoft text-xs pointer-events-none select-none">
            ⌕
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="buscar…"
            aria-label="buscar opção"
            className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg pl-7 pr-3 py-2 text-sm font-sans focus:border-brand focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          {vms.map((vm) => (
            <OptionCard key={vm.id} vm={vm} onClick={() => toggle(vm.id)} />
          ))}
          {vms.length === 0 && (
            <div className="text-center py-8">
              <p className="font-serif text-3xl text-inkSoft/40 mb-2">◈</p>
              <p className="text-[11px] font-sans text-inkSoft italic">
                {query ? "Nenhuma opção para esta busca." : "Nenhuma opção disponível."}
              </p>
            </div>
          )}
        </div>
      </SelectionDrawer>
    </>
  );
}
