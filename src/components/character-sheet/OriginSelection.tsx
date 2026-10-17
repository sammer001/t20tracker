"use client";

import { useCharacterStore, useAllTrainedSkills } from "../../store/character-store";
import { ORIGINS, ORIGIN_BY_ID } from "../../lib/constants/origins";
import { SKILL_BY_NAME } from "../../lib/constants/skills";
import { CREATION_ITEMS } from "../../lib/constants/items";
import { ALL_POWERS } from "../../lib/data/powers";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { OptionCard } from "../ui/OptionCard";
import { buildPickerOptions, type OptionVM } from "../../lib/ui/pickerOptions";
import { describePrerequisites } from "../../lib/utils/prerequisites";
import type { QueryCatalogs } from "../../lib/engine/queryResolver";
import type { Grant, PendingChoice } from "../../types/grants";

// A maioria das origens pede 2 benefícios, mas não é universal — Amnésico,
// por exemplo, só tem 1 opção na lista inteira (pick: 1). Fixar em 2 aqui
// deixava a origem impossível de confirmar (nunca batia benefitCount===2).
// Vira só o FALLBACK pra quando nenhuma origem está selecionada ainda.
const DEFAULT_MAX_BENEFITS = 2;
const CATALOGS: QueryCatalogs = { items: CREATION_ITEMS as never, powers: ALL_POWERS, skills: SKILL_BY_NAME };

interface OriginSelectionProps {
  onConfirm: () => void;
  onBack?: () => void;
}

export function OriginSelection({ onConfirm, onBack }: OriginSelectionProps) {
  const character = useCharacterStore((s) => s.character);
  const origin = useCharacterStore((s) => s.origin);
  const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);
  const setOrigin = useCharacterStore((s) => s.setOrigin);
  const toggleOriginBenefit = useCharacterStore((s) => s.toggleOriginBenefit);

  const allTrainedSkills = useAllTrainedSkills();

  const selectedGrants = origin ? resolvedChoices[`${origin}:beneficios`] ?? [] : [];
  const selectedOrigin = origin ? ORIGIN_BY_ID[origin] : null;
  const benefitCount = selectedGrants.length;

  const items: ChoiceListItem[] = ORIGINS.map((o) => ({
    id: o.id,
    title: o.name,
    group: o.supplementSource || "Livro Básico",
  }));

  // grant escolhido → id (perícia: nome; poder: abilityId) — casa com OptionVM.id.
  const selectedIds = selectedGrants.map((g) =>
    g.type === "ability" ? g.abilityId : g.type === "skill" ? g.skill : ""
  );

  // O choice :beneficios da origem é a fonte única das opções de benefício.
  const beneficios = selectedOrigin?.grants?.find(
    (g): g is Extract<Grant, { type: "choice" }> =>
      g.type === "choice" && g.choiceId === `${origin}:beneficios`
  );

  // pick real da origem (Amnésico: 1; a maioria: 2) — nunca um número fixo.
  const maxBenefits = beneficios?.pick ?? DEFAULT_MAX_BENEFITS;
  const isComplete = !!origin && benefitCount === maxBenefits;

  // Outras escolhas da origem, ALÉM do bloco de 2 benefícios (arma/armadura
  // por itemChoice, item por preço) — a escolha em si só acontece depois
  // (PendingChoicesDrawer, já com classe/atributos resolvidos), mas sem
  // avisar aqui o jogador só descobre que "ganhou algo" depois de confirmar
  // a origem, sem saber o quê. Poder de combate/Tormenta à escolha NÃO cai
  // aqui — é uma OPÇÃO dentro do próprio bloco de 2 benefícios (T20: "escolha
  // dois: duas perícias, dois poderes, ou uma perícia e um poder"), não uma
  // 3ª escolha à parte — ver query em `beneficios` abaixo.
  const extraGrants = (selectedOrigin?.grants ?? []).filter(
    (g): g is Extract<Grant, { type: "choice" | "itemChoice" }> =>
      (g.type === "choice" && g.choiceId !== `${origin}:beneficios`) || g.type === "itemChoice"
  );

  const benefitVms: OptionVM[] = beneficios
    ? buildPickerOptions(
        {
          choiceId: beneficios.choiceId,
          pick: beneficios.pick,
          remaining: beneficios.pick - benefitCount,
          options: beneficios.options.filter(
            (o) => !(o.type === "skill" && allTrainedSkills.includes(o.skill))
          ),
          collidingSkills: beneficios.options
            .filter((o) => o.type === "skill" && allTrainedSkills.includes(o.skill))
            .map((o) => (o as Extract<Grant, { type: "skill" }>).skill),
        } as PendingChoice,
        CATALOGS,
        selectedIds,
        undefined,
        undefined,
        // A tela de origem não valida pré-requisito (o personagem ainda está
        // sendo montado), mas listar o que o poder exige já ajuda a escolher.
        (powerId) => ({ all: describePrerequisites(powerId), unmet: [] })
      )
    : [];

  const counter = (
    <div className="flex items-center gap-2">
      <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">Benefícios</span>
      <span className={`text-xl font-bold font-serif ${benefitCount === maxBenefits ? "text-ok" : "text-brand"}`}>
        {benefitCount}
      </span>
      <span className="text-inkSoft font-sans text-sm">/ {maxBenefits}</span>
    </div>
  );

  return (
    <SelectionStepLayout
      stageLabel="Origem"
      selecionado={origin}
      title="Escolha sua Origem"
      characterSummary={
        character ? `${character.name} · ${character.race.name} · ${character.classes[0]?.class.name}` : undefined
      }
      counter={counter}
      onBack={onBack}
      confirm={{
        label: "Confirmar Origem →",
        disabled: !isComplete,
        onConfirm,
        helper: !origin
          ? "Selecione uma origem para continuar"
          : `Escolha mais ${maxBenefits - benefitCount} benefício${maxBenefits - benefitCount !== 1 ? "s" : ""}`,
      }}
      list={
        <ChoiceList
          items={items}
          selectedId={origin}
          onSelect={(id) => setOrigin(id)}
          searchPlaceholder="buscar origem…"
          emptyHint="Nenhuma origem encontrada."
          groupOrder={["Livro Básico", "Heróis de Arton"]}
          placeholderGroups={[{ label: "Ameaças de Arton", note: "Origens deste suplemento ainda não foram adicionadas." }]}
        />
      }
      detail={
        selectedOrigin ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-line bg-surface p-5">
              <h3 className="mb-2 font-serif text-2xl font-bold text-ink">{selectedOrigin.name}</h3>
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
                Benefícios
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {benefitVms.map((vm) => (
                  <OptionCard key={vm.id} vm={vm} onClick={() => toggleOriginBenefit(vm.id)} />
                ))}
              </div>
            </div>

            {extraGrants.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-3">
                  Também recebe
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {extraGrants.map((g) => (
                    <div
                      key={g.choiceId}
                      className="rounded-xl border border-line bg-surface px-4 py-3"
                    >
                      <p className="text-sm font-sans text-ink">{g.label}</p>
                      <p className="text-[10px] font-sans text-inkSoft mt-0.5">
                        Escolha liberada depois, na ficha do herói
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-line p-6 text-center">
            <div className="text-center px-6">
              <p className="text-inkSoft font-serif text-4xl mb-3">◈</p>
              <p className="font-sans text-sm text-inkSoft">
                Selecione uma origem para ver seus detalhes e benefícios
              </p>
            </div>
          </div>
        )
      }
    />
  );
}
