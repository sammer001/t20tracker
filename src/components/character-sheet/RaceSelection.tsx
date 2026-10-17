"use client";

import { useCharacterStore } from "../../store/character-store";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { BonusBadges } from "./BonusBadges";
import { getRaceGrants } from "../../lib/constants/raceGrants";
import { getAbilityDef } from "../../lib/data/abilities";
import { descricaoUtil } from "../../lib/ui/descricao";
import type { RaceOption } from "../../lib/character/buildCharacter";
import type { Grant } from "../../types/grants";

interface RaceTrait {
  id: string;
  name: string;
  description?: string;
}

// Traços raciais (habilidades) da raça, resolvidos de RACE_GRANTS + ABILITY_DEFS.
// Raça ainda não cadastrada em RACE_GRANTS → lista vazia (some o bloco).
function raceTraits(raceName: string): RaceTrait[] {
  return (getRaceGrants(raceName) ?? [])
    .filter((g): g is Extract<Grant, { type: "ability" }> => g.type === "ability")
    .map((g) => {
      const def = getAbilityDef(g.abilityId);
      return { id: g.abilityId, name: def?.name ?? g.abilityId, description: descricaoUtil(def?.description) };
    });
}

export function RaceSelection({
  races,
  onConfirm,
  onBack,
}: {
  races: RaceOption[];
  onConfirm: () => void;
  onBack?: () => void;
}) {
  const draftRaceId = useCharacterStore((s) => s.draftRaceId);
  const setDraftRace = useCharacterStore((s) => s.setDraftRace);
  const draftName = useCharacterStore((s) => s.draftName);
  const selected = races.find((r) => r.id === draftRaceId) ?? null;

  const items: ChoiceListItem[] = races.map((r) => ({
    id: r.id,
    title: r.name,
    group: r.supplementSource || "Livro Básico",
  }));

  const traits = selected ? raceTraits(selected.name) : [];

  return (
    <SelectionStepLayout
      stageLabel="Raça"
      selecionado={draftRaceId}
      title="Escolha sua Raça"
      characterSummary={draftName || undefined}
      onBack={onBack}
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
          groupOrder={["Livro Básico", "Heróis de Arton"]}
          placeholderGroups={[{ label: "Ameaças de Arton", note: "Raças deste suplemento ainda não foram adicionadas." }]}
        />
      }
      detail={
        selected ? (
          <div className="space-y-5">
            <div className="space-y-3 rounded-2xl border border-line bg-surface p-5">
              <h3 className="font-serif text-2xl font-bold text-ink">{selected.name}</h3>
              <p className="text-sm font-sans text-inkSoft leading-relaxed">{selected.description}</p>
              <BonusBadges entity={selected} />
            </div>

            {traits.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-3">
                  Traços Raciais
                </p>
                <div className="space-y-2">
                  {traits.map((t) => (
                    <div key={t.id} className="rounded-xl border border-line bg-surface px-4 py-3">
                      <span className="text-sm font-sans font-semibold text-ink">{t.name}</span>
                      {t.description && (
                        <p className="text-[11px] font-sans text-inkSoft leading-snug mt-0.5">{t.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-line p-6 text-center font-sans text-sm text-inkSoft">
            Selecione uma raça para ver seus detalhes.
          </div>
        )
      }
    />
  );
}
