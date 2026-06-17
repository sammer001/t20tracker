"use client";

import { useCharacterStore } from "../../store/character-store";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import type { RaceOption, ClassOption } from "../../lib/character/buildCharacter";

export function ClassSelection({
  races,
  classes,
  onConfirm,
}: {
  races: RaceOption[];
  classes: ClassOption[];
  onConfirm: () => void;
}) {
  const draftClassId = useCharacterStore((s) => s.draftClassId);
  const draftRaceId = useCharacterStore((s) => s.draftRaceId);
  const setDraftClass = useCharacterStore((s) => s.setDraftClass);
  const materializeCharacter = useCharacterStore((s) => s.materializeCharacter);
  const selected = classes.find((c) => c.id === draftClassId) ?? null;

  function handleConfirm() {
    const race = races.find((r) => r.id === draftRaceId);
    if (!race || !selected) return;
    materializeCharacter(race, selected);
    onConfirm();
  }

  const items: ChoiceListItem[] = classes.map((c) => ({ id: c.id, title: c.name }));

  return (
    <SelectionStepLayout
      stageLabel="Criação · Classe"
      title="Escolha sua Classe"
      confirm={{
        label: "Confirmar Classe →",
        disabled: !selected || !draftRaceId,
        onConfirm: handleConfirm,
        helper: !draftRaceId
          ? "Volte e escolha uma raça primeiro"
          : selected
          ? undefined
          : "Selecione uma classe para continuar",
      }}
      list={
        <ChoiceList
          items={items}
          selectedId={draftClassId}
          onSelect={(id) => setDraftClass(id)}
          searchPlaceholder="buscar classe…"
          emptyHint="Nenhuma classe encontrada."
        />
      }
      detail={
        selected ? (
          <div className="bg-canvas border border-line rounded-xl p-5 space-y-3">
            <h3 className="text-xl font-bold text-brand">{selected.name}</h3>
            <p className="text-sm font-sans text-inkSoft leading-relaxed">{selected.description}</p>
            <div className="flex gap-4 text-[11px] font-sans">
              <span className="text-ink">PV <span className="text-ok font-semibold">{selected.initialHp}</span></span>
              <span className="text-ink">PM <span className="text-pmInk font-semibold">{selected.initialMana}</span></span>
              <span className="text-ink">Atributo <span className="text-brand font-semibold uppercase">{selected.primaryAttribute}</span></span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center min-h-[320px] text-inkSoft font-sans text-sm italic">
            Selecione uma classe para ver seus detalhes.
          </div>
        )
      }
    />
  );
}
