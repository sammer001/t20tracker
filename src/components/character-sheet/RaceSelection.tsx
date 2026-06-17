"use client";

import { useCharacterStore } from "../../store/character-store";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { BonusBadges } from "./BonusBadges";
import type { RaceOption } from "../../lib/character/buildCharacter";

export function RaceSelection({
  races,
  onConfirm,
}: {
  races: RaceOption[];
  onConfirm: () => void;
}) {
  const draftRaceId = useCharacterStore((s) => s.draftRaceId);
  const setDraftRace = useCharacterStore((s) => s.setDraftRace);
  const draftName = useCharacterStore((s) => s.draftName);
  const selected = races.find((r) => r.id === draftRaceId) ?? null;

  const items: ChoiceListItem[] = races.map((r) => ({
    id: r.id,
    title: r.name,
    badge: r.supplementSource !== "Livro Básico" ? r.supplementSource : undefined,
  }));

  return (
    <SelectionStepLayout
      stageLabel="Criação · Raça"
      title="Escolha sua Raça"
      characterSummary={draftName || undefined}
      confirm={{
        label: "Confirmar Raça →",
        disabled: !selected,
        onConfirm,
        helper: selected ? undefined : "Selecione uma raça para continuar",
      }}
      list={
        <ChoiceList
          items={items}
          selectedId={draftRaceId}
          onSelect={(id) => setDraftRace(id)}
          searchPlaceholder="buscar raça…"
          emptyHint="Nenhuma raça encontrada."
        />
      }
      detail={
        selected ? (
          <div className="bg-canvas border border-line rounded-xl p-5 space-y-3">
            <h3 className="text-xl font-bold text-brand">{selected.name}</h3>
            <p className="text-sm font-sans text-inkSoft leading-relaxed">{selected.description}</p>
            <BonusBadges entity={selected} />
          </div>
        ) : (
          <div className="flex items-center justify-center min-h-[320px] text-inkSoft font-sans text-sm italic">
            Selecione uma raça para ver seus detalhes.
          </div>
        )
      }
    />
  );
}
