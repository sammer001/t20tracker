"use client";

import { useMemo, useState, useEffect } from "react";
import { Lock } from "lucide-react";
import { useCharacterStore } from "../../store/character-store";
import {
  SPELLS,
  SCHOOL_COLORS,
  ALL_SCHOOLS,
  getSpellBudget,
  spellSummary,
} from "../../lib/constants/spells";
import type { SpellDef, SpellSchool } from "../../lib/constants/spells";
import { maxCircle } from "../../lib/engine/grants";
import { SpellDetailPopover, SpellDetailHint } from "./SpellDetailPopover";
import { WizardBackButton } from "./WizardBackButton";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import { canLearnSpell, shouldFallbackToFullList } from "../../lib/engine/spellAccess";
import {
  matchesTradition,
  traditionFilterIsUseful,
  type TraditionFilter,
} from "../../lib/ui/spellFilters";
import { getClassAbilities } from "../../lib/constants/classAbilities";

interface SpellbookSelectionProps {
  onConfirm: () => void;
  onBack?: () => void;
}

export function SpellbookSelection({ onConfirm, onBack }: SpellbookSelectionProps) {
  const character   = useCharacterStore((s) => s.character);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const toggleSpell = useCharacterStore((s) => s.toggleSpell);
  const bonusSpellsLimit = useCharacterStore((s) => s.bonusSpellsLimit);

  const [circle, setCircle]               = useState<1 | 2 | 3 | 4 | 5>(1);
  const [activeSchools, setActiveSchools] = useState<SpellSchool[]>([]);
  const [tradition, setTradition]         = useState<TraditionFilter>("todas");

  // ── Trava de Círculo por nível (derivada do seletor do engine) ──
  const maxAllowedCircle = maxCircle(character?.level ?? 1);

  const primaryClass = character?.classes[0]?.class;
  // Limite total = base da classe + bônus de habilidades (ex.: Mago: +1).
  const baseBudget   = getSpellBudget(primaryClass?.name ?? "");
  const budget       = baseBudget + bonusSpellsLimit;
  const knownCount   = knownSpells.length;
  const isMaxed      = knownCount >= budget;
  const isComplete   = knownCount === budget;

  // ── Regras de acesso derivadas (tradição × escolas) ──
  const derived = useDerivedCharacter();
  const accessRules = useMemo(() => derived?.resolved.spellAccessRules ?? [], [derived]);

  // Guarda defensiva: classe tem escolha de escolas ainda não selada?
  const classAbilitiesChoices = useCharacterStore((s) => s.classAbilitiesChoices);
  const schoolsAbility = getClassAbilities(primaryClass?.name ?? "").find(
    (a) => a.choiceType === "spell-schools"
  );
  const schoolsPending =
    !!schoolsAbility && !classAbilitiesChoices[schoolsAbility.id]?.isFinalized;

  // Compat: conjurador de classe não migrada (sem regras) → lista inteira + warn.
  const useFallback = shouldFallbackToFullList(accessRules, baseBudget > 0);
  useEffect(() => {
    if (useFallback) {
      console.warn(
        `[spellAccess] ${primaryClass?.name}: conjurador sem regras de acesso — exibindo lista completa (classe não migrada).`
      );
    }
  }, [useFallback, primaryClass?.name]);

  // Escolas permitidas: união das regras (regra sem schools = todas).
  const allowedSchools: SpellSchool[] = useMemo(() => {
    if (useFallback || accessRules.some((r) => !r.schools || r.schools.length === 0)) {
      return [...ALL_SCHOOLS];
    }
    const set = new Set<string>();
    for (const r of accessRules) for (const s of r.schools ?? []) set.add(s);
    return ALL_SCHOOLS.filter((s) => set.has(s));
  }, [accessRules, useFallback]);

  function toggleSchool(school: SpellSchool) {
    setActiveSchools((prev) =>
      prev.includes(school) ? prev.filter((s) => s !== school) : [...prev, school]
    );
  }

  // Tudo que esta ficha PODE aprender (só o acesso, sem os filtros da tela) —
  // é sobre isso que o filtro de tradição decide se tem o que separar.
  const acessiveis = useMemo(
    () =>
      SPELLS.filter((s) =>
        useFallback
          ? s.circle <= maxAllowedCircle
          : canLearnSpell(s, accessRules, character?.level ?? 1)
      ),
    [maxAllowedCircle, accessRules, useFallback, character?.level]
  );

  const mostrarFiltroDeTradicao = useMemo(
    () => traditionFilterIsUseful(acessiveis),
    [acessiveis]
  );

  const visibleSpells = useMemo(
    () =>
      acessiveis.filter((s) => {
        if (s.circle !== circle) return false;
        if (activeSchools.length > 0 && !activeSchools.includes(s.school)) return false;
        if (!matchesTradition(s, tradition)) return false;
        return true;
      }),
    [acessiveis, circle, activeSchools, tradition]
  );

  if (!character || !primaryClass) return null;

  // Estado teoricamente impossível (o wizard sela as escolas antes deste passo),
  // mas defensivo: melhor um aviso claro do que uma lista vazia muda.
  if (schoolsPending) {
    return (
      <div className="min-h-screen bg-canvas text-ink font-serif px-4 py-12">
        <div className="max-w-xl mx-auto text-center bg-canvas border border-line rounded-xl p-8">
          <p className="text-2xl mb-2">✦</p>
          <p className="font-bold text-brand mb-1">Escolas de magia pendentes</p>
          <p className="text-sm font-sans text-inkSoft">
            Volte ao passo <span className="font-semibold">Habilidades de Classe</span> e
            finalize a escolha das escolas de magia antes de montar o grimório.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif px-4 py-12">
      <div className="max-w-5xl mx-auto">

        {/* ── Cabeçalho ──────────────────────────────────────── */}
        <div className="text-center mb-6">
          <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-2">
            Criação · Grimório
          </p>
          <h2 className="text-3xl font-bold text-brand">Seleção de Magias</h2>
          <p className="text-inkSoft font-sans text-sm mt-1">
            {character.name} · {character.race.name} · {primaryClass.name}
          </p>
        </div>

        {/* ── Contador fixo ─────────────────────────────────── */}
        <div className="sticky top-4 z-10 mb-6">
          <div className="bg-surface border border-line rounded-xl px-5 py-3 flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-3">
              <span className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold">
                Magias Aprendidas
              </span>
              {isComplete && (
                <span className="text-[10px] font-sans text-ok bg-surface2 border border-line rounded px-2 py-0.5">
                  Grimório completo
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-2xl font-bold font-serif ${
                  isComplete ? "text-ok" : "text-brand"
                }`}
              >
                {knownCount}
              </span>
              <span className="text-inkSoft font-sans font-semibold">/ {budget}</span>
            </div>
          </div>
          <div className="h-1 bg-canvas rounded-full mt-1 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, budget > 0 ? (knownCount / budget) * 100 : 0)}%`,
                backgroundColor: isComplete ? "rgb(var(--ok))" : "rgb(var(--accentGold))",
              }}
            />
          </div>
        </div>

        {/* ── Filtros ────────────────────────────────────────── */}
        <div className="mb-5 bg-canvas border border-line rounded-xl p-4 space-y-3">

          {/* Círculo — rótulo em cima no celular (com os cinco botões e a nota
              de nível, ele não cabia numa linha só e o texto era cortado). */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold sm:w-14 sm:shrink-0">
              Círculo
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {([1, 2, 3, 4, 5] as const).map((c) => {
                const locked = c > maxAllowedCircle;
                return (
                  <button
                    key={c}
                    onClick={() => { if (!locked) setCircle(c); }}
                    disabled={locked}
                    title={locked ? `Disponível em níveis superiores (atual: nível ${character.level})` : undefined}
                    className={`w-8 h-8 rounded-lg text-sm font-serif font-bold transition-all duration-150 flex items-center justify-center ${
                      locked
                        ? "bg-canvas border border-line text-inkSoft cursor-not-allowed opacity-60"
                        : circle === c
                        ? "bg-brand text-surface shadow-[0_0_12px_rgba(213,33,34,0.4)]"
                        : "bg-canvas border border-line text-inkSoft hover:border-brand/50 hover:text-ink"
                    }`}
                  >
                    {locked ? <Lock className="w-3.5 h-3.5" aria-hidden /> : c}
                  </button>
                );
              })}
              <span className="ml-2 text-[10px] font-sans text-inkSoft">
                Nível {character.level} · até o {maxAllowedCircle}º Círculo
              </span>
            </div>
          </div>

          {/* Tradição — só quando a lista acessível tem as duas (Druida, ou a
              classe que caiu na lista inteira por falta de regra cadastrada).
              "Ambas" aparece nos dois filtros: é magia das duas listas. */}
          {mostrarFiltroDeTradicao && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold sm:w-14 sm:shrink-0">
                Tradição
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {TRADICOES.map(({ id, label }) => {
                  const ativo = tradition === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={ativo}
                      onClick={() => setTradition(id)}
                      className={`inline-flex min-h-11 items-center px-3.5 rounded-full border text-[10px] font-sans font-semibold transition-all duration-150 ${
                        ativo
                          ? "bg-brand border-brand text-surface"
                          : "bg-canvas border-line text-inkSoft hover:border-brand/50 hover:text-ink"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                <span className="self-center text-[10px] font-sans text-inkSoft">
                  magias “ambas” entram nos dois
                </span>
              </div>
            </div>
          )}

          {/* Escola */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
            <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold sm:w-14 sm:shrink-0 sm:pt-1.5">
              Escola
            </span>
            <div className="flex flex-wrap gap-1.5">
              {allowedSchools.map((school) => {
                const isActive = activeSchools.includes(school);
                const colors   = SCHOOL_COLORS[school];
                return (
                  <button
                    key={school}
                    onClick={() => toggleSchool(school)}
                    className={`text-[10px] font-sans font-semibold px-2.5 py-1 rounded-full border transition-all duration-150 ${
                      isActive
                        ? colors.pill
                        : "bg-canvas border-line text-inkSoft hover:border-line hover:text-inkSoft"
                    }`}
                  >
                    {school}
                  </button>
                );
              })}
              {activeSchools.length > 0 && (
                <button
                  onClick={() => setActiveSchools([])}
                  className="text-[10px] font-sans px-2.5 py-1 rounded-full border border-line text-inkSoft hover:text-pv hover:border-pv transition-colors"
                >
                  ✕ limpar
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Classe conjuradora sem regra de acesso cadastrada: a lista cai no
            catálogo inteiro (as duas tradições). Isso já acontecia, mas só
            aparecia como console.warn — quem estava jogando via a mistura e
            não tinha como saber que era lacuna nossa, não regra da classe. */}
        {useFallback && (
          <div className="mb-4 rounded-xl border border-alert1/40 bg-alert1/5 px-4 py-2.5">
            <p className="text-[10px] font-sans text-inkSoft leading-relaxed">
              <span className="font-semibold text-alert1">Lista completa.</span>{" "}
              As regras de acesso a magias de {primaryClass.name} ainda não estão
              cadastradas, então a grade mostra o catálogo inteiro — arcanas e
              divinas. Use o filtro de tradição e confira a lista da sua classe
              no livro antes de escolher.
            </p>
          </div>
        )}

        {/* ── Info do orçamento ──────────────────────────────── */}
        <div className="mb-4 bg-canvas border border-line rounded-xl px-4 py-2.5">
          <p className="text-[10px] font-sans text-inkSoft leading-relaxed">
            <span className="text-inkSoft font-semibold">{primaryClass.name}</span> pode
            aprender{" "}
            <span className="text-brand font-semibold">{budget}</span> magia
            {budget !== 1 ? "s" : ""} iniciais
            {bonusSpellsLimit > 0 && (
              <span className="text-pmInk">
                {" "}({baseBudget} base <span className="font-semibold">+{bonusSpellsLimit}</span> do Caminho do Mago)
              </span>
            )}
            .
            {isMaxed ? (
              <span className="text-ok ml-1">
                Limite atingido — clique em uma magia aprendida para removê-la.
              </span>
            ) : (
              knownCount > 0 && (
                <span className="text-inkSoft ml-1">
                  Faltam{" "}
                  <span className="text-brand">{budget - knownCount}</span> para
                  completar o grimório.
                </span>
              )
            )}
          </p>
        </div>

        {/* Aviso: como ver o detalhe completo (texto adapta ao dispositivo). */}
        <SpellDetailHint className="mb-3 px-1" />

        {/* ── Grid de magias ─────────────────────────────────── */}
        {visibleSpells.length === 0 ? (
          <div className="flex items-center justify-center h-52 rounded-xl border border-dashed border-line bg-canvas mb-8">
            <div className="text-center">
              <p className="text-inkSoft text-4xl mb-2">✦</p>
              <p className="text-inkSoft text-sm font-sans italic">
                Nenhuma magia de {circle}º Círculo
                {activeSchools.length > 0 || tradition !== "todas" ? " com esses filtros" : ""}.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
            {visibleSpells.map((spell) => {
              const isKnown  = knownSpells.includes(spell.id);
              const isLocked = !isKnown && isMaxed;
              return (
                <SpellCard
                  key={spell.id}
                  spell={spell}
                  isKnown={isKnown}
                  isLocked={isLocked}
                  onClick={() => {
                    if (!isLocked) toggleSpell(spell.id);
                  }}
                />
              );
            })}
          </div>
        )}

        {/* ── Confirmar ──────────────────────────────────────── */}
        <div className="space-y-2">
          <div className="flex gap-3">
            <WizardBackButton onBack={onBack} />
            <button
              onClick={onConfirm}
              className="flex-1 py-3.5 bg-brand text-surface font-bold rounded-xl font-serif text-base tracking-wide transition-all hover:bg-brandDark active:scale-[0.99]"
            >
              {isComplete ? "Confirmar Grimório →" : "Continuar sem magias →"}
            </button>
          </div>
          {!isComplete && (
            <p className="text-center text-xs font-sans text-inkSoft">
              {knownCount === 0
                ? `Selecione até ${budget} magia${budget !== 1 ? "s" : ""} para seu grimório`
                : `Você pode aprender mais ${budget - knownCount} magia${budget - knownCount !== 1 ? "s" : ""}`}
            </p>
          )}
        </div>

      </div>
    </div>
  );
}

const TRADICOES: { id: TraditionFilter; label: string }[] = [
  { id: "todas",  label: "Todas" },
  { id: "arcana", label: "Arcanas" },
  { id: "divina", label: "Divinas" },
];

// ─── Card de magia ────────────────────────────────────────────

function SpellCard({
  spell,
  isKnown,
  isLocked,
  onClick,
}: {
  spell: SpellDef;
  isKnown: boolean;
  isLocked: boolean;
  onClick: () => void;
}) {
  const colors  = SCHOOL_COLORS[spell.school];
  const cardCls = isKnown ? colors.selected : colors.card;

  return (
    // Wrapper = região de hover (desktop) + âncora do ⓘ/painel. Clique no botão
    // SELECIONA; o ⓘ (irmão, no canto livre do rodapé) só abre o detalhe — sem
    // colisão de toque. h-full mantém o ⓘ colado à base mesmo com cards desiguais.
    <SpellDetailPopover spell={spell} className="h-full" triggerClassName="bottom-3 right-3">
    <button
      onClick={onClick}
      disabled={isLocked}
      className={`
        group w-full h-full text-left rounded-xl border p-4
        transition-all duration-200
        ${isLocked ? "opacity-35 cursor-not-allowed" : "cursor-pointer hover:-translate-y-0.5 active:translate-y-0"}
        ${cardCls}
      `}
    >
      {/* Linha superior: escola + círculo */}
      <div className="flex items-center justify-between mb-3">
        <span
          className={`text-[9px] font-sans font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${colors.badge}`}
        >
          {spell.school}
        </span>
        <div className="flex items-center gap-1.5">
          {isKnown && (
            <span className="text-ok text-xs leading-none font-bold">✓</span>
          )}
          <span className="text-[9px] font-sans text-inkSoft bg-canvas/70 border border-line px-1.5 py-0.5 rounded capitalize">
            {spell.tradition}
          </span>
          <span className="text-[9px] font-sans text-inkSoft bg-canvas/70 border border-line px-1.5 py-0.5 rounded">
            {spell.circle}º círc.
          </span>
        </div>
      </div>

      {/* Nome da magia */}
      <p
        className={`text-base font-serif font-bold mb-2 leading-tight transition-colors ${
          isKnown ? "text-ink" : "text-ink group-hover:text-ink"
        }`}
      >
        {spell.name}
      </p>

      {/* Descrição */}
      <p className="text-[11px] font-sans text-inkSoft leading-relaxed line-clamp-3 mb-3">
        {spellSummary(spell)}
      </p>

      {/* Metadados: execução + custo */}
      <div className="flex items-center gap-4 pt-2.5 border-t border-line/50">
        <span className="flex items-center gap-1 text-[10px] font-sans text-inkSoft">
          <span className="text-inkSoft">⚡</span>
          {spell.execution}
        </span>
        <span className="flex items-center gap-1 text-[10px] font-sans text-inkSoft">
          <span className="text-inkSoft">◈</span>
          {spell.cost} PM
        </span>
      </div>
    </button>
    </SpellDetailPopover>
  );
}
