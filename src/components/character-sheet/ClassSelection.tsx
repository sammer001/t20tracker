"use client";

import { useCharacterStore } from "../../store/character-store";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { ClassAbilitiesManager, pendingClassAbilityChoices } from "./ClassAbilitiesManager";
import type { RaceOption, ClassOption } from "../../lib/character/buildCharacter";

export function ClassSelection({
  races,
  classes,
  onConfirm,
  onBack,
}: {
  races: RaceOption[];
  classes: ClassOption[];
  onConfirm: () => void;
  onBack?: () => void;
}) {
  const draftClassId = useCharacterStore((s) => s.draftClassId);
  const draftRaceId = useCharacterStore((s) => s.draftRaceId);
  const setDraftClass = useCharacterStore((s) => s.setDraftClass);
  const materializeCharacter = useCharacterStore((s) => s.materializeCharacter);
  const classAbilitiesChoices = useCharacterStore((s) => s.classAbilitiesChoices);
  const selected = classes.find((c) => c.id === draftClassId) ?? null;
  const pending = pendingClassAbilityChoices(selected?.name, classAbilitiesChoices);

  function handleConfirm() {
    const race = races.find((r) => r.id === draftRaceId);
    if (!race || !selected || pending > 0) return;
    materializeCharacter(race, selected);
    onConfirm();
  }

  const items: ChoiceListItem[] = classes.map((c) => ({
    id: c.id,
    title: c.name,
    group: c.supplementSource || "Livro Básico",
  }));

  return (
    <SelectionStepLayout
      stageLabel="Criação · Classe"
      title="Escolha sua Classe"
      onBack={onBack}
      confirm={{
        label: "Confirmar Classe →",
        disabled: !selected || !draftRaceId || pending > 0,
        onConfirm: handleConfirm,
        helper: !draftRaceId
          ? "Volte e escolha uma raça primeiro"
          : !selected
          ? "Selecione uma classe para continuar"
          : pending > 0
          ? `Confirme ${pending === 1 ? "a escolha" : "as escolhas"} de habilidade para continuar`
          : undefined,
      }}
      list={
        <ChoiceList
          items={items}
          selectedId={draftClassId}
          onSelect={(id) => setDraftClass(id)}
          searchPlaceholder="buscar classe…"
          emptyHint="Nenhuma classe encontrada."
          groupOrder={["Livro Básico", "Heróis de Arton"]}
          placeholderGroups={[{ label: "Ameaças de Arton", note: "Classes deste suplemento ainda não foram adicionadas." }]}
        />
      }
      detail={
        selected ? (
          <div className="space-y-5">
            <div className="bg-canvas border border-line rounded-xl p-5 space-y-3">
              <h3 className="text-xl font-bold text-brand">{selected.name}</h3>
              <p className="text-sm font-sans text-inkSoft leading-relaxed">{selected.description}</p>
              <div className="flex gap-4 text-[11px] font-sans">
                <span className="text-ink">PV <span className="text-ok font-semibold">{selected.initialHp}</span></span>
                <span className="text-ink">PM <span className="text-pmInk font-semibold">{selected.initialMana}</span></span>
                <span className="text-ink">Atributo <span className="text-brand font-semibold uppercase">{selected.primaryAttribute}</span></span>
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-3">
                Habilidades de Classe
              </p>
              <ClassAbilitiesManager className={selected.name} />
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
