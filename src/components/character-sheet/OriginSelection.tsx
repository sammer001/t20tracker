"use client";

import { useCharacterStore, useAllTrainedSkills } from "../../store/character-store";
import { ORIGINS, ORIGIN_BY_ID } from "../../lib/constants/origins";
import { SKILL_BY_NAME, ATTR_ABBR } from "../../lib/constants/skills";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { OptionCard } from "../ui/OptionCard";
import type { OptionVM } from "../../lib/ui/pickerOptions";
import type { OriginBenefit } from "../../lib/constants/origins";

const MAX_BENEFITS = 2;

interface OriginSelectionProps {
  onConfirm: () => void;
}

export function OriginSelection({ onConfirm }: OriginSelectionProps) {
  const character = useCharacterStore((s) => s.character);
  const origin = useCharacterStore((s) => s.origin);
  const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);
  const setOrigin = useCharacterStore((s) => s.setOrigin);
  const toggleOriginBenefit = useCharacterStore((s) => s.toggleOriginBenefit);

  const allTrainedSkills = useAllTrainedSkills();

  const selectedGrants = origin ? resolvedChoices[`${origin}:beneficios`] ?? [] : [];
  const selectedOrigin = origin ? ORIGIN_BY_ID[origin] : null;
  const benefitCount = selectedGrants.length;
  const isComplete = !!origin && benefitCount === MAX_BENEFITS;

  const items: ChoiceListItem[] = ORIGINS.map((o) => ({
    id: o.id,
    title: o.name,
    subtitle: o.description ? `${o.description.split(".")[0]}.` : undefined,
  }));

  function benefitVm(benefit: OriginBenefit): OptionVM {
    const isSelected =
      benefit.type === "skill"
        ? selectedGrants.some((g) => g.type === "skill" && (g as { type: "skill"; skill: string }).skill === benefit.name)
        : selectedGrants.some((g) => g.type === "ability" && (g as { type: "ability"; abilityId: string }).abilityId === benefit.id);
    const alreadyTrained = benefit.type === "skill" && allTrainedSkills.includes(benefit.name);
    const atLimit = !isSelected && !alreadyTrained && benefitCount >= MAX_BENEFITS;
    const skillDef = benefit.type === "skill" ? SKILL_BY_NAME[benefit.name] : null;
    const tag =
      benefit.type === "skill"
        ? { label: `Perícia${skillDef ? ` · ${ATTR_ABBR[skillDef.attr]}` : ""}`, tone: "skill" as const }
        : { label: "Poder", tone: "power" as const };

    return {
      id: benefit.id,
      title: benefit.name,
      description: benefit.description || undefined,
      typeTag: tag,
      state: isSelected ? "selected" : alreadyTrained ? "alreadyOwned" : atLimit ? "lockedLimit" : "available",
      reason: alreadyTrained ? "já treinada" : atLimit ? `limite ${MAX_BENEFITS}/${MAX_BENEFITS} atingido` : undefined,
    };
  }

  const counter = (
    <div className="flex items-center gap-2">
      <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">Benefícios</span>
      <span className={`text-xl font-bold font-serif ${benefitCount === MAX_BENEFITS ? "text-ok" : "text-brand"}`}>
        {benefitCount}
      </span>
      <span className="text-inkSoft font-sans text-sm">/ {MAX_BENEFITS}</span>
    </div>
  );

  return (
    <SelectionStepLayout
      stageLabel="Criação · Etapa 5 de 6"
      title="Escolha sua Origem"
      characterSummary={
        character ? `${character.name} · ${character.race.name} · ${character.classes[0]?.class.name}` : undefined
      }
      counter={counter}
      confirm={{
        label: "Confirmar Origem →",
        disabled: !isComplete,
        onConfirm,
        helper: !origin
          ? "Selecione uma origem para continuar"
          : `Escolha mais ${MAX_BENEFITS - benefitCount} benefício${MAX_BENEFITS - benefitCount !== 1 ? "s" : ""}`,
      }}
      list={
        <ChoiceList
          items={items}
          selectedId={origin}
          onSelect={(id) => setOrigin(id)}
          searchPlaceholder="buscar origem…"
          emptyHint="Nenhuma origem encontrada."
        />
      }
      detail={
        selectedOrigin ? (
          <div className="space-y-5">
            <div className="bg-canvas border border-line rounded-xl p-5">
              <h3 className="text-xl font-bold text-brand mb-2">{selectedOrigin.name}</h3>
              <p className="text-sm font-sans text-inkSoft leading-relaxed mb-4">{selectedOrigin.description}</p>
              <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
                Itens Concedidos
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedOrigin.grantedItems.map((item) => (
                  <span key={item} className="text-[11px] font-sans bg-surface border border-line text-ink px-2.5 py-1 rounded-lg">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-3">
                Escolha {MAX_BENEFITS} Benefícios
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedOrigin.benefitOptions.map((benefit) => (
                  <OptionCard key={benefit.id} vm={benefitVm(benefit)} onClick={() => toggleOriginBenefit(benefit.id)} />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-line bg-canvas min-h-[320px]">
            <div className="text-center px-6">
              <p className="text-inkSoft font-serif text-4xl mb-3">◈</p>
              <p className="text-inkSoft font-sans text-sm italic">
                Selecione uma origem para ver seus detalhes e benefícios
              </p>
            </div>
          </div>
        )
      }
    />
  );
}
