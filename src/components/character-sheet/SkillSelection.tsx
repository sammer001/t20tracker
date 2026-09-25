"use client";

import { useMemo } from "react";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import { SKILLS, ATTR_ABBR, skillSummary, type SkillDef } from "../../lib/constants/skills";
import { SkillDetailPopover } from "./SkillDetailPopover";
import { WizardBackButton } from "./WizardBackButton";

interface SkillSelectionProps {
  onConfirm: () => void;
  onBack?: () => void;
}

export function SkillSelection({ onConfirm, onBack }: SkillSelectionProps) {
  const character          = useCharacterStore((s) => s.character);
  const classTrainedSkills = useCharacterStore((s) => s.classTrainedSkills);
  const intTrainedSkills   = useCharacterStore((s) => s.intTrainedSkills);
  const toggleClassSkill   = useCharacterStore((s) => s.toggleClassSkill);
  const toggleIntSkill     = useCharacterStore((s) => s.toggleIntSkill);
  const derived            = useDerivedCharacter();

  const primaryClass = character?.classes[0]?.class;

  // ─── Orçamentos separados ────────────────────────────────
  const { classBudget, intBudget, fixedSkills, classSkills } = useMemo(() => {
    if (!primaryClass || !derived) {
      return {
        classBudget: 0,
        intBudget: 0,
        fixedSkills: [] as string[],
        classSkills: [] as string[],
      };
    }
    return {
      // Limite da Classe: escolhas base concedidas pela classe (independe de INT)
      classBudget: Math.max(0, primaryClass.flexibleSkillChoices),
      // Limite de INT: o modificador FINAL de Inteligência (≥ 0). O livro diz
      // "você recebe um número de perícias treinadas igual a sua Inteligência
      // (se positiva)" — e final, não base, porque bônus racial e grants de
      // atributo contam. Vinha do motor legado, que somava o bônus racial à
      // pontuação e só depois dividia por dois; aqui vem do motor de verdade.
      intBudget:   Math.max(0, derived.modifiers.int),
      fixedSkills: primaryClass.fixedSkills,
      classSkills: primaryClass.classSkills,
    };
  }, [primaryClass, derived]);

  // Cards do Bloco 1: apenas perícias da classe (fixas + disponíveis),
  // fixas primeiro, depois alfabético.
  const classDisplaySkills = useMemo(() => {
    const inClass = new Set([...fixedSkills, ...classSkills]);
    return SKILLS.filter((s) => inClass.has(s.name)).sort((a, b) => {
      const aFixed = fixedSkills.includes(a.name);
      const bFixed = fixedSkills.includes(b.name);
      if (aFixed && !bFixed) return -1;
      if (!aFixed && bFixed) return 1;
      return a.name.localeCompare(b.name, "pt-BR");
    });
  }, [fixedSkills, classSkills]);

  // Cards do Bloco 2: TODAS as perícias do jogo, em ordem alfabética.
  const allDisplaySkills = useMemo(
    () => [...SKILLS].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    []
  );

  if (!character || !primaryClass || !derived) return null;

  const classChosen = classTrainedSkills.length;
  const intChosen   = intTrainedSkills.length;
  const intMod      = derived.modifiers.int;

  const classComplete = classChosen === classBudget;
  const intComplete   = intChosen === intBudget;
  const isComplete    = classComplete && intComplete;

  // Total para a barra de progresso global
  const totalTrained = fixedSkills.length + classChosen + intChosen;
  const totalAllowed = fixedSkills.length + classBudget + intBudget;
  const intWouldReset = intChosen > 0;

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif px-4 py-12">
      <div className="max-w-4xl mx-auto">

        {/* ── Cabeçalho ───────────────────────────────────── */}
        <div className="mb-6">
          <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-2">
            Criação · Perícias
          </p>
          <h2 className="text-3xl font-bold text-brand">Seleção de Perícias</h2>
          <p className="text-inkSoft font-sans text-sm mt-1">
            {character.name} · {character.race.name} · {primaryClass.name}
          </p>
        </div>

        {/* ── Progresso global (fixo no topo) ───────────────── */}
        <div className="sticky top-[73px] z-10 mb-6">
          <div className="bg-surface border border-line rounded-xl px-5 py-3 flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-3">
              <span className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold">
                Perícias Treinadas
              </span>
              <span className="text-[10px] font-sans text-inkSoft">
                ({fixedSkills.length} fixas + {classChosen} classe + {intChosen} INT)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-2xl font-bold font-serif ${
                  isComplete ? "text-ok" : "text-brand"
                }`}
              >
                {totalTrained}
              </span>
              <span className="text-inkSoft font-sans font-semibold">/ {totalAllowed}</span>
            </div>
          </div>
          <div className="h-1 bg-canvas rounded-full mt-1 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${totalAllowed > 0 ? Math.min(100, (totalTrained / totalAllowed) * 100) : 0}%`,
                backgroundColor: isComplete ? "rgb(var(--ok))" : "rgb(var(--accentGold))",
              }}
            />
          </div>
        </div>

        {/* ── Aviso: diminuir INT reseta as perícias bônus ──── */}
        {intWouldReset && (
          <div className="mb-6 bg-surface border border-line rounded-xl px-4 py-3">
            <p className="text-[11px] font-sans text-brand leading-relaxed">
              <span className="font-semibold">Atenção:</span> se você retornar e diminuir sua{" "}
              <span className="text-brand">Inteligência</span>, apenas as perícias bônus de INT
              serão reiniciadas. As perícias da classe permanecem intactas.
            </p>
          </div>
        )}

        {/* ══════════════ BLOCO 1 — PERÍCIAS DA CLASSE ══════════════ */}
        <SkillBlock
          title="Perícias da Classe"
          subtitle={`${primaryClass.name} permite escolher entre as perícias abaixo.`}
          chosen={classChosen}
          budget={classBudget}
          budgetLabel="Limite da Classe"
          accent="rgb(var(--accentGold))"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {classDisplaySkills.map((skill) => {
              const isFixed    = fixedSkills.includes(skill.name);
              const isSelected = classTrainedSkills.includes(skill.name);
              const isMaxed    = !isFixed && !isSelected && classChosen >= classBudget;

              return (
                <SkillCard
                  key={`class-${skill.name}`}
                  skill={skill}
                  state={
                    isFixed      ? "fixed"
                    : isSelected ? "selected"
                    : isMaxed    ? "locked"
                    : "available"
                  }
                  onClick={() => toggleClassSkill(skill.name)}
                />
              );
            })}
          </div>
        </SkillBlock>

        {/* ══════════════ BLOCO 2 — BÔNUS DE INTELIGÊNCIA ══════════════ */}
        <SkillBlock
          title="Bônus de Inteligência"
          subtitle={
            intBudget > 0
              ? "Seu modificador de INT concede perícias extras — qualquer perícia do jogo."
              : "Sua Inteligência não concede perícias bônus (modificador ≤ 0)."
          }
          chosen={intChosen}
          budget={intBudget}
          budgetLabel="Modificador de INT"
          accent="rgb(var(--accentPurple))"
        >
          {intBudget === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-canvas px-4 py-6 text-center">
              <p className="text-inkSoft font-sans text-sm italic">
                Aumente sua Inteligência (mod. {intMod >= 0 ? "+" : ""}{intMod}) para liberar perícias bônus.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {allDisplaySkills.map((skill) => {
                // Regra de Ouro (espelho visual): perícias já cobertas pela
                // classe (fixas ou escolhidas no Bloco 1) ficam bloqueadas.
                const byClass    = fixedSkills.includes(skill.name) || classTrainedSkills.includes(skill.name);
                const isSelected = intTrainedSkills.includes(skill.name);
                const isMaxed    = !isSelected && intChosen >= intBudget;

                return (
                  <SkillCard
                    key={`int-${skill.name}`}
                    skill={skill}
                    state={
                      byClass      ? "classTrained"
                      : isSelected ? "selected"
                      : isMaxed    ? "locked"
                      : "available"
                    }
                    onClick={() => toggleIntSkill(skill.name, intBudget)}
                  />
                );
              })}
            </div>
          )}
        </SkillBlock>

        {/* ── Botão de confirmação ──────────────────────────── */}
        <div className="sticky bottom-0 z-10 bg-canvas pt-3 pb-6 space-y-2 mt-8">
          <div className="flex gap-3">
            <WizardBackButton onBack={onBack} />
            <button
              onClick={onConfirm}
              disabled={!isComplete}
              className="flex-1 py-3.5 bg-brand text-surface font-bold rounded-xl font-serif text-base tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark active:scale-[0.99]"
            >
              Confirmar Perícias →
            </button>
          </div>

          {!isComplete && (
            <p className="text-center text-xs font-sans text-inkSoft">
              {!classComplete && (
                <>
                  Faltam{" "}
                  <span className="text-brand font-semibold">{classBudget - classChosen}</span>{" "}
                  perícia(s) de classe
                </>
              )}
              {!classComplete && !intComplete && " · "}
              {!intComplete && (
                <>
                  Faltam{" "}
                  <span className="text-pmInk font-semibold">{intBudget - intChosen}</span>{" "}
                  perícia(s) de INT
                </>
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Bloco visual (cabeçalho + contador + conteúdo) ───────────

function SkillBlock({
  title,
  subtitle,
  chosen,
  budget,
  budgetLabel,
  accent,
  children,
}: {
  title: string;
  subtitle: string;
  chosen: number;
  budget: number;
  budgetLabel: string;
  accent: string;
  children: React.ReactNode;
}) {
  const complete = chosen === budget;
  return (
    <section className="mb-8">
      <div className="flex items-end justify-between gap-4 mb-3 border-b border-line pb-2">
        <div className="min-w-0">
          <h3 className="text-lg font-bold font-serif" style={{ color: accent }}>
            {title}
          </h3>
          <p className="text-[11px] font-sans text-inkSoft mt-0.5">{subtitle}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans">
            {budgetLabel}
          </p>
          <p className="font-sans font-semibold">
            <span className="text-[10px] text-inkSoft">Escolhidas: </span>
            <span
              className="text-base font-bold"
              style={{ color: complete ? "rgb(var(--ok))" : accent }}
            >
              {chosen}
            </span>
            <span className="text-inkSoft text-sm"> / {budget}</span>
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

// ─── Card individual de perícia ───────────────────────────────

type CardState = "fixed" | "selected" | "available" | "locked" | "classTrained";

interface SkillCardProps {
  skill: SkillDef;
  state: CardState;
  onClick: () => void;
}

function SkillCard({ skill, state, onClick }: SkillCardProps) {
  const { name, untrained } = skill;
  const attrAbbr = ATTR_ABBR[skill.attr];
  const styles: Record<CardState, string> = {
    fixed: "bg-surface2 border-ok cursor-default shadow-[0_0_0_1px_#2a6b3540]",
    selected: "bg-surface2 border-pmInk cursor-pointer shadow-[0_0_0_1px_#6b5fd440] hover:border-pmInk",
    available: "bg-canvas border-line cursor-pointer hover:border-brand hover:bg-surface",
    locked: "bg-canvas border-line cursor-not-allowed opacity-40",
    // Bloqueada por já estar treinada pela classe (Bloco 2)
    classTrained: "bg-surface2 border-line cursor-not-allowed opacity-50",
  };

  const iconEl =
    state === "fixed" ? (
      <span className="text-ok text-sm leading-none">✓</span>
    ) : state === "selected" ? (
      <span className="text-pmInk text-sm leading-none">✓</span>
    ) : state === "classTrained" ? (
      <span className="text-ok/60 text-sm leading-none">✓</span>
    ) : state === "locked" ? (
      <span className="text-inkSoft text-sm leading-none">○</span>
    ) : (
      <span className="text-inkSoft text-sm leading-none group-hover:text-inkSoft transition-colors">○</span>
    );

  const nameColor =
    state === "fixed"        ? "text-ok"
    : state === "selected"   ? "text-pmInk"
    : state === "classTrained" ? "text-inkSoft"
    : state === "locked"     ? "text-inkSoft"
    : "text-ink";

  const isDisabled = state === "fixed" || state === "locked" || state === "classTrained";

  return (
    // Wrapper = região de hover (desktop) + âncora do ⓘ/painel, mesmo padrão do
    // grimório (SpellDetailPopover). Clique no botão SELECIONA; o ⓘ (irmão, no
    // canto inferior livre) só abre o detalhe completo — sem colisão de toque.
    <SkillDetailPopover skill={skill} className="h-full" triggerClassName="bottom-2.5 right-2.5">
      <button
        onClick={onClick}
        disabled={isDisabled}
        className={`group w-full h-full text-left rounded-xl border px-4 pt-3 pb-8 transition-all duration-150 ${styles[state]}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {iconEl}
            <span className={`text-sm font-serif font-semibold truncate ${nameColor}`}>
              {name}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {state === "fixed" && (
              <span className="text-[8px] font-sans uppercase tracking-wider bg-surface2 text-ok border border-line px-1.5 py-0.5 rounded">
                Fixa
              </span>
            )}
            {state === "classTrained" && (
              <span className="text-[8px] font-sans uppercase tracking-wider bg-surface2 text-ok border border-line px-1.5 py-0.5 rounded whitespace-nowrap">
                Treinada pela Classe
              </span>
            )}
            {untrained && state !== "fixed" && state !== "classTrained" && (
              <span className="text-[8px] font-sans uppercase tracking-wider text-inkSoft border border-line px-1.5 py-0.5 rounded">
                Livre
              </span>
            )}
            <span
              className={`text-[10px] font-sans font-semibold px-2 py-0.5 rounded border ${
                state === "fixed"
                  ? "bg-surface2 text-ok border-line"
                  : state === "selected"
                  ? "bg-surface2 text-pmInk border-pmInk"
                  : "bg-canvas text-inkSoft border-line"
              }`}
            >
              {attrAbbr}
            </span>
          </div>
        </div>

        <p className="text-[10px] font-sans text-inkSoft leading-snug line-clamp-2 mt-1.5">
          {skillSummary(skill)}
        </p>
      </button>
    </SkillDetailPopover>
  );
}
