"use client";

import { useCharacterStore, useAllTrainedSkills } from "../../store/character-store";
import { ORIGINS, ORIGIN_BY_ID } from "../../lib/constants/origins";
import type { OriginBenefit } from "../../lib/constants/origins";
import { SKILL_BY_NAME, ATTR_ABBR } from "../../lib/constants/skills";

const MAX_BENEFITS = 2;

interface OriginSelectionProps {
  onConfirm: () => void;
}

export function OriginSelection({ onConfirm }: OriginSelectionProps) {
  const character       = useCharacterStore((s) => s.character);
  const origin          = useCharacterStore((s) => s.origin);
  const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);
  const setOrigin       = useCharacterStore((s) => s.setOrigin);
  const toggleOriginBenefit = useCharacterStore((s) => s.toggleOriginBenefit);

  // Trava anti-duplicação: união de fixas + perícias de classe + bônus de INT.
  const allTrainedSkills = useAllTrainedSkills();

  const selectedGrants = origin ? (resolvedChoices[`${origin}:beneficios`] ?? []) : [];
  const selectedOrigin = origin ? ORIGIN_BY_ID[origin] : null;
  const benefitCount   = selectedGrants.length;
  const isComplete     = !!origin && benefitCount === MAX_BENEFITS;

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif px-4 py-12">
      <div className="max-w-5xl mx-auto">

        {/* ── Cabeçalho ─────────────────────────────────────── */}
        <div className="text-center mb-6">
          <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-2">
            Criação · Etapa 5 de 6
          </p>
          <h2 className="text-3xl font-bold text-brand">Escolha sua Origem</h2>
          {character && (
            <p className="text-inkSoft font-sans text-sm mt-1">
              {character.name} · {character.race.name} · {character.classes[0]?.class.name}
            </p>
          )}
        </div>

        {/* ── Contador fixo ─────────────────────────────────── */}
        <div className="sticky top-4 z-10 mb-6">
          <div className="bg-surface border border-line rounded-xl px-5 py-3 flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold shrink-0">
                Origem
              </span>
              {selectedOrigin ? (
                <span className="text-brand text-sm font-semibold font-serif truncate">
                  {selectedOrigin.name}
                </span>
              ) : (
                <span className="text-inkSoft text-sm font-sans italic">nenhuma selecionada</span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold">
                Benefícios
              </span>
              <span
                className={`text-2xl font-bold font-serif ${
                  benefitCount === MAX_BENEFITS ? "text-ok" : "text-brand"
                }`}
              >
                {benefitCount}
              </span>
              <span className="text-inkSoft font-sans font-semibold">/ {MAX_BENEFITS}</span>
            </div>
          </div>
          <div className="h-1 bg-canvas rounded-full mt-1 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(benefitCount / MAX_BENEFITS) * 100}%`,
                backgroundColor: benefitCount === MAX_BENEFITS ? "#6abf69" : "#d4a853",
              }}
            />
          </div>
        </div>

        {/* ── Layout de duas colunas ────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 mb-8">

          {/* ─ Lista de origens ─ */}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-3">
              Origens Disponíveis
            </p>
            <div className="space-y-2">
              {ORIGINS.map((orig) => {
                const isSelected = origin === orig.id;
                return (
                  <button
                    key={orig.id}
                    onClick={() => setOrigin(orig.id)}
                    className={`w-full text-left rounded-xl border px-4 py-3 transition-all duration-150 ${
                      isSelected
                        ? "bg-canvas border-brand shadow-[0_0_0_1px_#d4a85330]"
                        : "bg-canvas border-line hover:border-brand/50 hover:bg-surface"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-serif font-semibold ${
                          isSelected ? "text-brand" : "text-ink"
                        }`}
                      >
                        {orig.name}
                      </span>
                      {isSelected && (
                        <span className="text-brand text-sm leading-none">✓</span>
                      )}
                    </div>
                    <p className="text-[10px] font-sans text-inkSoft mt-0.5 leading-snug line-clamp-2">
                      {orig.description.split(".")[0]}.
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ─ Painel de detalhes + benefícios ─ */}
          {selectedOrigin ? (
            <div className="space-y-5">

              {/* Card de detalhes da origem */}
              <div className="bg-canvas border border-line rounded-xl p-5">
                <h3 className="text-xl font-bold text-brand mb-2">{selectedOrigin.name}</h3>
                <p className="text-sm font-sans text-inkSoft leading-relaxed mb-4">
                  {selectedOrigin.description}
                </p>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
                    Itens Concedidos
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedOrigin.grantedItems.map((item) => (
                      <span
                        key={item}
                        className="text-[11px] font-sans bg-surface border border-line text-ink px-2.5 py-1 rounded-lg"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Escolha de benefícios */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
                    Escolha {MAX_BENEFITS} Benefícios
                  </p>
                  <span
                    className={`text-xs font-sans ${
                      benefitCount === MAX_BENEFITS ? "text-ok" : "text-inkSoft"
                    }`}
                  >
                    {benefitCount} de {MAX_BENEFITS} selecionados
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedOrigin.benefitOptions.map((benefit) => {
                    const isSelected =
                      benefit.type === "skill"
                        ? selectedGrants.some(
                            (g) => g.type === "skill" && (g as { type: "skill"; skill: string }).skill === benefit.name
                          )
                        : selectedGrants.some(
                            (g) => g.type === "ability" && (g as { type: "ability"; abilityId: string }).abilityId === benefit.id
                          );
                    // Trava de segurança: perícia da origem que o personagem
                    // JÁ treinou (classe, fixa ou bônus de INT) não pode ser
                    // escolhida de novo — seria perícia duplicada.
                    const alreadyTrained =
                      benefit.type === "skill" && allTrainedSkills.includes(benefit.name);
                    const isLocked =
                      !isSelected && !alreadyTrained && benefitCount >= MAX_BENEFITS;
                    const skillDef = benefit.type === "skill" ? SKILL_BY_NAME[benefit.name] : null;

                    return (
                      <BenefitCard
                        key={benefit.id}
                        benefit={benefit}
                        skillAttr={skillDef ? ATTR_ABBR[skillDef.attr] : null}
                        isSelected={isSelected}
                        isLocked={isLocked}
                        alreadyTrained={alreadyTrained}
                        onClick={() => {
                          if (alreadyTrained || isLocked) return;
                          toggleOriginBenefit(benefit.id);
                        }}
                      />
                    );
                  })}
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
          )}
        </div>

        {/* ── Botão de confirmação ────────────────────────────── */}
        <div className="space-y-2">
          <button
            onClick={onConfirm}
            disabled={!isComplete}
            className="w-full py-3.5 bg-brand text-surface font-bold rounded-xl font-serif text-base tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark active:scale-[0.99]"
          >
            Confirmar Origem →
          </button>
          {!isComplete && (
            <p className="text-center text-xs font-sans text-inkSoft">
              {!origin
                ? "Selecione uma origem para continuar"
                : `Escolha mais ${MAX_BENEFITS - benefitCount} benefício${
                    MAX_BENEFITS - benefitCount !== 1 ? "s" : ""
                  } para continuar`}
            </p>
          )}
        </div>

      </div>
    </div>
  );
}

// ─── Card de benefício ────────────────────────────────────────

function BenefitCard({
  benefit,
  skillAttr,
  isSelected,
  isLocked,
  alreadyTrained,
  onClick,
}: {
  benefit: OriginBenefit;
  skillAttr: string | null;
  isSelected: boolean;
  isLocked: boolean;
  alreadyTrained: boolean;
  onClick: () => void;
}) {
  // "Já treinada" tem prioridade visual sobre o bloqueio por limite.
  const containerCls = alreadyTrained
    ? "bg-canvas border-line opacity-50 grayscale cursor-not-allowed"
    : isSelected
    ? "bg-surface2 border-pmInk shadow-[0_0_0_1px_#6b5fd430] hover:border-pmInk cursor-pointer"
    : isLocked
    ? "bg-canvas border-line opacity-40 cursor-not-allowed"
    : "bg-canvas border-line hover:border-brand hover:bg-surface cursor-pointer";

  return (
    <button
      onClick={onClick}
      disabled={isLocked || alreadyTrained}
      className={`w-full text-left rounded-xl border px-4 py-3.5 transition-all duration-150 ${containerCls}`}
    >
      <div className="flex items-start gap-3">
        {/* Indicador de seleção */}
        <span
          className={`text-sm leading-none mt-0.5 shrink-0 ${
            isSelected ? "text-pmInk" : "text-inkSoft"
          }`}
        >
          {isSelected ? "✓" : "○"}
        </span>

        {/* Conteúdo */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-0.5">
            <p
              className={`text-sm font-serif font-semibold ${
                isSelected
                  ? "text-pmInk"
                  : isLocked || alreadyTrained
                  ? "text-inkSoft"
                  : "text-ink"
              }`}
            >
              {benefit.name}
            </p>
            {alreadyTrained && (
              <span className="text-[10px] font-sans font-semibold text-inkSoft whitespace-nowrap">
                (Já treinada)
              </span>
            )}
            <div className="flex gap-1">
              <span
                className={`text-[8px] font-sans uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                  benefit.type === "skill"
                    ? isSelected
                      ? "bg-surface2 text-pmInk border-pmInk"
                      : "bg-canvas text-inkSoft border-line"
                    : isSelected
                    ? "bg-surface2 text-pmInk border-pmInk"
                    : "bg-canvas text-inkSoft border-line"
                }`}
              >
                {benefit.type === "skill" ? "Perícia" : "Poder"}
              </span>
              {skillAttr && (
                <span
                  className={`text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded border ${
                    isSelected
                      ? "bg-surface2 text-pmInk border-pmInk"
                      : "bg-canvas text-inkSoft border-line"
                  }`}
                >
                  {skillAttr}
                </span>
              )}
            </div>
          </div>
          <p
            className={`text-[10px] font-sans leading-snug ${
              isSelected ? "text-pmInk" : "text-inkSoft"
            }`}
          >
            {benefit.description}
          </p>
        </div>
      </div>
    </button>
  );
}
