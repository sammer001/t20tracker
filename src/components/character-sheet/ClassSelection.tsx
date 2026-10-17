"use client";

import { useCharacterStore } from "../../store/character-store";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { ClassAbilitiesManager } from "./ClassAbilitiesManager";
import { escolhasQueFaltam } from "../../lib/character/escolhasDeClasse";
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
  const draftName = useCharacterStore((s) => s.draftName);
  const setDraftClass = useCharacterStore((s) => s.setDraftClass);
  const materializeCharacter = useCharacterStore((s) => s.materializeCharacter);
  const selarEscolhasCompletas = useCharacterStore((s) => s.selarEscolhasCompletas);
  const classAbilitiesChoices = useCharacterStore((s) => s.classAbilitiesChoices);
  const selected = classes.find((c) => c.id === draftClassId) ?? null;
  const pending = escolhasQueFaltam(selected?.name, classAbilitiesChoices);

  function handleConfirm() {
    const race = races.find((r) => r.id === draftRaceId);
    if (!race || !selected || pending > 0) return;
    // Sela aqui o que o jogador completou no card (caminho, escolas,
    // perícias): era um segundo botão, "Confirmar Escolha", antes deste.
    selarEscolhasCompletas(selected.name);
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
      stageLabel="Classe"
      selecionado={draftClassId}
      title="Escolha sua Classe"
      characterSummary={[draftName, races.find((r) => r.id === draftRaceId)?.name].filter(Boolean).join(" · ") || undefined}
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
          ? `Complete ${pending === 1 ? "a escolha" : "as escolhas"} de habilidade para continuar`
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
            <div className="space-y-3 rounded-2xl border border-line bg-surface p-5">
              <h3 className="font-serif text-2xl font-bold text-ink">{selected.name}</h3>
              <p className="text-sm font-sans text-inkSoft leading-relaxed">{selected.description}</p>
              <div className="flex flex-wrap gap-1.5 font-sans text-[11px] font-semibold">
                <span className="rounded-full border border-pv/30 bg-pv/5 px-2.5 py-1 text-pv dark:text-alert2">
                  <span className="opacity-70">PV</span> {selected.initialHp}
                </span>
                <span className="rounded-full border border-pmInk/30 bg-pmInk/5 px-2.5 py-1 text-pmInk">
                  <span className="opacity-70">PM</span> {selected.initialMana}
                </span>
                <span className="rounded-full border border-line bg-canvas px-2.5 py-1 uppercase text-inkSoft">
                  <span className="opacity-70">Atributo</span> {selected.primaryAttribute}
                </span>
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
          <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-line p-6 text-center font-sans text-sm text-inkSoft">
            Selecione uma classe para ver seus detalhes.
          </div>
        )
      }
    />
  );
}
