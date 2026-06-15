"use client";

import { useMemo, useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../lib/engine/character";
import { CREATION_ITEMS } from "../../lib/constants/items";
import { GENERAL_POWERS } from "../../lib/data/powers/general";
import type { QueryCatalogs } from "../../lib/engine/queryResolver";
import { shouldPickerHandle } from "../../lib/engine/claimedChoices";
import { buildPickerOptions } from "../../lib/ui/pickerOptions";
import { matchesQuery } from "../../lib/ui/choiceSearch";
import { SelectionDrawer } from "../ui/SelectionDrawer";
import { OptionCard } from "../ui/OptionCard";
import type { Grant } from "../../types/grants";

const CATALOGS: QueryCatalogs = { items: CREATION_ITEMS as never, powers: GENERAL_POWERS };

export function PendingChoicesDrawer() {
  const derived = useDerivedCharacter();
  const resolveChoice = useCharacterStore((s) => s.resolveChoice);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Record<string, string[]>>({});

  const pending = useMemo(
    () => (derived?.pendingChoices ?? []).filter(shouldPickerHandle),
    [derived]
  );

  const current = pending[0] ?? null;

  if (!current) {
    return null;
  }

  const selectedIds = draft[current.choiceId] ?? [];
  const allVms = buildPickerOptions(current, CATALOGS, selectedIds);
  const vms = allVms.filter((v) => matchesQuery(v.title, query));
  const complete = selectedIds.length === current.pick;

  function toggle(id: string) {
    setDraft((d) => {
      const cur = d[current!.choiceId] ?? [];
      if (cur.includes(id)) return { ...d, [current!.choiceId]: cur.filter((x) => x !== id) };
      if (cur.length >= current!.pick) return d;
      return { ...d, [current!.choiceId]: [...cur, id] };
    });
  }

  function confirm() {
    const grants: Grant[] = (draft[current!.choiceId] ?? [])
      .map((id) => allVms.find((v) => v.id === id)?.grant)
      .filter((g): g is Grant => !!g);
    resolveChoice(current!.choiceId, grants);
    setDraft((d) => {
      const next = { ...d };
      delete next[current!.choiceId];
      return next;
    });
    setQuery("");
    setOpen(false);
  }

  const title = `Escolha ${current.pick === 1 ? "1 opção" : `${current.pick} opções`}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl border border-brand bg-surface/95 backdrop-blur px-4 py-2.5 text-sm font-sans font-semibold text-brand shadow-lg transition-colors hover:bg-surface2"
      >
        <span aria-hidden>◈</span>
        {pending.length} escolha{pending.length !== 1 ? "s" : ""} pendente{pending.length !== 1 ? "s" : ""}
      </button>

      <SelectionDrawer
        open={open}
        onClose={() => setOpen(false)}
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
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="buscar…"
          aria-label="buscar opção"
          className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg px-3 py-2 text-sm font-sans focus:border-brand focus:outline-none mb-3"
        />
        <div className="space-y-2">
          {vms.map((vm) => (
            <OptionCard key={vm.id} vm={vm} onClick={() => toggle(vm.id)} />
          ))}
          {vms.length === 0 && (
            <p className="text-[11px] font-sans text-inkSoft italic px-1 py-2">Nenhuma opção.</p>
          )}
        </div>
      </SelectionDrawer>
    </>
  );
}
