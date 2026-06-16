"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCharacterStore } from "../../store/character-store";
import {
  DIVINDADES,
  getDivindade,
  DOMAIN_COLORS,
} from "../../lib/data/divindades";
import {
  makeDevotionContext,
  selectableGods,
  isDivineCasterClass,
  resolveGrantedPowerCount,
  hasHolySymbol,
} from "../../lib/engine/devotion";
import { GRANTED_POWER_BY_ID } from "../../lib/data/grantedPowers";
import { BEM_DEVOTION_ID, PANTEAO_DEVOTION_ID } from "../../types/devotion";
import type { ChosenEnergy, Divindade } from "../../types/devotion";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { OptionCard } from "../ui/OptionCard";
import type { OptionVM } from "../../lib/ui/pickerOptions";

interface DevotionSelectionProps {
  onConfirm: () => void;
}

export function DevotionSelection({ onConfirm }: DevotionSelectionProps) {
  const character = useCharacterStore((s) => s.character);
  const devotion = useCharacterStore((s) => s.devotion);
  const creationInventory = useCharacterStore((s) => s.creationInventory);
  const setDevotion = useCharacterStore((s) => s.setDevotion);
  const clearDevotion = useCharacterStore((s) => s.clearDevotion);
  const setEnergyChoice = useCharacterStore((s) => s.setEnergyChoice);
  const chooseGrantedPower = useCharacterStore((s) => s.chooseGrantedPower);

  // Selo local da canalização (imutável após confirmada) — espelha o
  // isFinalized do Caminho do Arcanista, com a mesma animação de fechamento.
  const [energySealed, setEnergySealed] = useState(false);
  useEffect(() => {
    // Trocar de deus reabre a escolha de energia.
    setEnergySealed(false);
  }, [devotion?.godId]);

  const ctx = useMemo(
    () =>
      makeDevotionContext(
        character?.race?.name,
        character?.classes.map((c) => c.class.name) ?? []
      ),
    [character]
  );

  const isDivine = isDivineCasterClass(ctx.classSlugs);
  const isPaladino = ctx.classSlugs.includes("paladino");
  const gods = useMemo(() => selectableGods(ctx, DIVINDADES), [ctx]);

  const broadId =
    devotion?.godId === BEM_DEVOTION_ID || devotion?.godId === PANTEAO_DEVOTION_ID
      ? devotion.godId
      : null;
  const selectedGod = getDivindade(devotion?.godId);
  const hasSymbol = hasHolySymbol(creationInventory);

  const powerLimit = selectedGod ? resolveGrantedPowerCount(ctx, selectedGod) : 0;
  const chosenPowers = devotion?.chosenPowers ?? [];
  const energyNeeded = selectedGod?.canalizarEnergia === "escolha";
  const energyDone = !energyNeeded || !!devotion?.energyChoice;
  const powersDone = powerLimit === 0 || chosenPowers.length === powerLimit;

  const isComplete = (!!selectedGod && energyDone && powersDone) || !!broadId;
  // Devoção é obrigatória só para conjuradores divinos; senão pode pular.
  const canProceed = isDivine ? isComplete : !devotion || isComplete;

  const godItems: ChoiceListItem[] = gods.map((g) => ({
    id: g.id,
    title: g.nome,
    subtitle: g.dominio,
  }));

  function powerVm(pid: string): OptionVM | null {
    const power = GRANTED_POWER_BY_ID[pid];
    if (!power) return null;
    const isSelected = chosenPowers.includes(pid);
    const atLimit = !isSelected && chosenPowers.length >= powerLimit;
    return {
      id: pid,
      title: power.nome,
      description: power.description?.trim().startsWith("//")
        ? "Efeito aplicado via Grants — descrição do livro pendente."
        : power.description || undefined,
      typeTag: { label: "Poder", tone: "power" },
      state: isSelected ? "selected" : atLimit ? "lockedLimit" : "available",
      reason: atLimit ? `limite ${powerLimit}/${powerLimit} atingido` : undefined,
    };
  }

  const counter =
    powerLimit > 0 ? (
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">Poderes</span>
        <span className={`text-xl font-bold font-serif ${powersDone ? "text-ok" : "text-brand"}`}>{chosenPowers.length}</span>
        <span className="text-inkSoft font-sans text-sm">/ {powerLimit}</span>
      </div>
    ) : undefined;

  return (
    <SelectionStepLayout
      stageLabel="Criação · Devoção"
      title="Escolha sua Devoção"
      characterSummary={
        character ? `${character.name} · ${character.race.name} · ${character.classes[0]?.class.name}` : undefined
      }
      counter={counter}
      confirm={{
        label: !devotion && !isDivine ? "Seguir sem Devoção →" : "Confirmar Devoção →",
        disabled: !canProceed,
        onConfirm,
        helper: !selectedGod
          ? "Escolha um deus para continuar"
          : !energyDone
          ? "Confirme a canalização de energia"
          : `Escolha mais ${powerLimit - chosenPowers.length} poder(es) concedido(s)`,
      }}
      list={
        <div className="flex flex-col min-h-0 h-full">
          <div className="mb-2 shrink-0">
            {isDivine ? (
              <span className="text-[10px] font-sans font-semibold text-pv bg-surface2 border border-pv rounded px-2 py-0.5">Obrigatória</span>
            ) : (
              <span className="text-[10px] font-sans text-inkSoft border border-line rounded px-2 py-0.5">Opcional</span>
            )}
          </div>
          <div className="flex-1 min-h-0">
            {gods.length > 0 ? (
              <ChoiceList
                items={godItems}
                selectedId={devotion?.godId}
                onSelect={(id) => setDevotion(id)}
                searchPlaceholder="buscar deus…"
                emptyHint="Nenhum deus encontrado."
              />
            ) : (
              <p className="text-[11px] font-sans text-inkSoft italic border border-dashed border-line rounded-lg p-3">
                Nenhum deus específico disponível para esta combinação de raça e classe.
              </p>
            )}
          </div>

          {isPaladino && (
            <div className="pt-2 space-y-2 shrink-0">
              <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans">Devoção Ampla</p>
              <BroadCard label="O Bem" hint="+2 PM por patamar · sem poderes concedidos" selected={broadId === BEM_DEVOTION_ID} onClick={() => setDevotion(BEM_DEVOTION_ID)} />
              <BroadCard label="Panteão" hint="Devoção a todos os deuses · restrições menores" selected={broadId === PANTEAO_DEVOTION_ID} onClick={() => setDevotion(PANTEAO_DEVOTION_ID)} />
            </div>
          )}

          {devotion && (
            <button
              onClick={() => clearDevotion()}
              className="mt-3 w-full text-[10px] font-sans text-inkSoft hover:text-pv border border-line hover:border-pv rounded-lg py-1.5 transition-colors shrink-0"
            >
              Limpar devoção
            </button>
          )}
        </div>
      }
      detail={
        broadId ? (
          <BroadDetail broadId={broadId} />
        ) : selectedGod ? (
          <div className="space-y-5">
            <GodDetail god={selectedGod} />
            {energyNeeded && (
              <EnergyChoice
                energy={devotion?.energyChoice}
                sealed={energySealed}
                onPick={(e) => setEnergyChoice(e)}
                onSeal={() => setEnergySealed(true)}
                onEdit={() => setEnergySealed(false)}
              />
            )}
            {powerLimit > 0 && <HolySymbolBanner present={hasSymbol} />}
            {powerLimit > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-3">
                  Poderes Concedidos
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedGod.poderesConcedidos.map((pid) => {
                    const vm = powerVm(pid);
                    return vm ? <OptionCard key={pid} vm={vm} onClick={() => chooseGrantedPower(pid)} /> : null;
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-line bg-canvas min-h-[320px]">
            <div className="text-center px-6">
              <p className="text-inkSoft font-serif text-4xl mb-3">✦</p>
              <p className="text-inkSoft font-sans text-sm italic">
                Selecione um deus para ver dogmas, obrigações e poderes concedidos
              </p>
            </div>
          </div>
        )
      }
    />
  );
}

// ─── Card de deus (cor por domínio) ───────────────────────────
function GodCard({
  god,
  selected,
  onClick,
}: {
  god: Divindade;
  selected: boolean;
  onClick: () => void;
}) {
  const c = DOMAIN_COLORS[god.domainTheme];
  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-xl border px-4 py-3 transition-all duration-150 ${
        selected ? c.selected : c.card
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`text-sm font-serif font-semibold ${selected ? c.accent : "text-ink"}`}>
          {god.nome}
        </span>
        {selected && <span className={`text-sm leading-none ${c.accent}`}>✓</span>}
      </div>
      <p className="text-[10px] font-sans text-inkSoft mt-0.5">{god.dominio}</p>
    </button>
  );
}

function BroadCard({
  label,
  hint,
  selected,
  onClick,
}: {
  label: string;
  hint: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-xl border px-4 py-2.5 transition-all duration-150 ${
        selected
          ? "border-brand bg-canvas"
          : "border-line bg-canvas hover:border-brand/50"
      }`}
    >
      <span className={`text-sm font-serif font-semibold ${selected ? "text-brand" : "text-ink"}`}>
        {label}
      </span>
      <p className="text-[9px] font-sans text-inkSoft mt-0.5">{hint}</p>
    </button>
  );
}

// ─── Detalhe do deus ──────────────────────────────────────────
function GodDetail({ god }: { god: Divindade }) {
  const c = DOMAIN_COLORS[god.domainTheme];
  const energyLabel =
    god.canalizarEnergia === "positiva"
      ? "Positiva ☀"
      : god.canalizarEnergia === "negativa"
      ? "Negativa ☾"
      : "À escolha";
  return (
    <div className="bg-canvas border border-line rounded-xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className={`text-xl font-bold ${c.accent}`}>{god.nome}</h3>
        <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${c.badge}`}>
          {god.dominio}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 text-[10px] font-sans">
        <Tag label="Energia" value={energyLabel} />
        <Tag label="Arma Preferida" value={god.armaPreferida} />
      </div>

      <PlaceholderBlock title="Crenças" text={god.crencas} />
      <PlaceholderBlock title="Obrigações" text={god.obrigacoes} accent />
    </div>
  );
}

function Tag({ label, value }: { label: string; value: string }) {
  return (
    <span className="bg-surface border border-line text-ink px-2.5 py-1 rounded-lg">
      <span className="text-inkSoft">{label}: </span>
      {value}
    </span>
  );
}

// Texto de conteúdo licenciado (placeholder) — estilizado como pendente.
function PlaceholderBlock({
  title,
  text,
  accent,
}: {
  title: string;
  text: string;
  accent?: boolean;
}) {
  const isTodo = text.trim().startsWith("//");
  return (
    <div>
      <p className={`text-[10px] uppercase tracking-widest font-sans font-semibold mb-1 ${accent ? "text-brand" : "text-inkSoft"}`}>
        {title}
      </p>
      <p
        className={`text-xs font-sans leading-relaxed ${
          isTodo ? "text-inkSoft italic" : "text-inkSoft"
        }`}
      >
        {isTodo ? "A preencher do livro (conteúdo licenciado)." : text}
      </p>
    </div>
  );
}

// ─── Nó de canalização (positiva/negativa) ────────────────────
function EnergyChoice({
  energy,
  sealed,
  onPick,
  onSeal,
  onEdit,
}: {
  energy: ChosenEnergy | undefined;
  sealed: boolean;
  onPick: (e: ChosenEnergy) => void;
  onSeal: () => void;
  onEdit: () => void;
}) {
  const OPTIONS: { id: ChosenEnergy; label: string; glyph: string; cls: string }[] = [
    { id: "positiva", label: "Energia Positiva", glyph: "☀", cls: "border-alert1 bg-alert1/10 text-alert1" },
    { id: "negativa", label: "Energia Negativa", glyph: "☾", cls: "border-pmInk bg-pm/10 text-pmInk" },
  ];

  return (
    <div className="bg-canvas border border-line rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
          Canalizar Energia
        </p>
        {sealed && (
          <button
            onClick={onEdit}
            className="text-[9px] font-sans text-inkSoft hover:text-brand"
          >
            editar
          </button>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {sealed && energy ? (
          <motion.div
            key="sealed"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2 text-sm font-serif text-ink"
          >
            <span className="text-lg">{energy === "positiva" ? "☀" : "☾"}</span>
            Canalização {energy === "positiva" ? "Positiva" : "Negativa"} selada
          </motion.div>
        ) : (
          <motion.div
            key="editor"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              {OPTIONS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => onPick(o.id)}
                  className={`rounded-lg border px-3 py-3 text-center transition-all ${
                    energy === o.id
                      ? o.cls
                      : "border-line bg-canvas text-inkSoft hover:border-brand/50"
                  }`}
                >
                  <div className="text-2xl mb-1">{o.glyph}</div>
                  <div className="text-xs font-sans font-semibold">{o.label}</div>
                </button>
              ))}
            </div>
            <button
              onClick={onSeal}
              disabled={!energy}
              className="w-full py-2 bg-surface text-brand border border-line rounded-lg text-xs font-sans font-semibold tracking-wide transition-colors disabled:opacity-35 disabled:cursor-not-allowed hover:bg-surface2"
            >
              Selar canalização (imutável)
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Banner de símbolo sagrado ────────────────────────────────
function HolySymbolBanner({ present }: { present: boolean }) {
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${
        present
          ? "border-line bg-surface2"
          : "border-pv bg-surface2"
      }`}
    >
      <span className={present ? "text-ok" : "text-pv"}>
        {present ? "✦" : "⚠"}
      </span>
      <p className="text-[11px] font-sans leading-snug">
        {present ? (
          <span className="text-ok">
            Símbolo Sagrado no inventário — poderes concedidos ativos.
          </span>
        ) : (
          <span className="text-pv">
            Sem Símbolo Sagrado: os poderes concedidos ficam{" "}
            <strong>inativos</strong> até você obter um (item com a característica{" "}
            <em>Símbolo Sagrado</em>).
          </span>
        )}
      </p>
    </div>
  );
}

// ─── Card de poder concedido ──────────────────────────────────
function PowerCard({
  name,
  description,
  selected,
  locked,
  inactive,
  onClick,
}: {
  name: string;
  description: string;
  selected: boolean;
  locked: boolean;
  inactive: boolean;
  onClick: () => void;
}) {
  const isTodo = description.trim().startsWith("//");
  return (
    <button
      onClick={onClick}
      disabled={locked}
      className={`w-full text-left rounded-xl border px-4 py-3.5 transition-all duration-150 ${
        selected
          ? "bg-surface2 border-pmInk shadow-[0_0_0_1px_#6b5fd430] cursor-pointer"
          : locked
          ? "bg-canvas border-line opacity-40 cursor-not-allowed"
          : "bg-canvas border-line hover:border-brand cursor-pointer"
      }`}
    >
      <div className="flex items-center gap-2 mb-0.5">
        <span className={`text-sm leading-none shrink-0 ${selected ? "text-pmInk" : "text-inkSoft"}`}>
          {selected ? "✓" : "○"}
        </span>
        <p className={`text-sm font-serif font-semibold ${selected ? "text-pmInk" : "text-ink"}`}>
          {name}
        </p>
        {selected && inactive && (
          <span className="text-[9px] font-sans font-semibold text-inkSoft whitespace-nowrap">
            (inativo)
          </span>
        )}
      </div>
      <p className="text-[10px] font-sans leading-snug text-inkSoft">
        {isTodo ? "Efeito mecânico aplicado via Grants — descrição do livro pendente." : description}
      </p>
    </button>
  );
}

// ─── Detalhe de devoção ampla (Bem / Panteão) ─────────────────
function BroadDetail({ broadId }: { broadId: string }) {
  const isBem = broadId === BEM_DEVOTION_ID;
  return (
    <div className="bg-canvas border border-line rounded-xl p-5 space-y-3">
      <h3 className="text-xl font-bold text-brand">
        {isBem ? "Devoção ao Bem" : "Devoção ao Panteão"}
      </h3>
      <p className="text-sm font-sans text-inkSoft leading-relaxed">
        {isBem
          ? "Você não serve a um deus específico, mas aos ideais do Bem. Não recebe poderes concedidos, porém canaliza fé pura: +2 Pontos de Mana por patamar de poder."
          : "Você honra todo o Panteão dos deuses bondosos. Sem poderes concedidos, mas com obrigações mais brandas — você não está preso aos dogmas de uma única divindade."}
      </p>
      <div className="flex items-start gap-2 bg-surface2 border border-line rounded p-2">
        <span className="text-ok">✦</span>
        <p className="text-[11px] font-sans text-ok">
          {isBem
            ? "Grant aplicado: +2 PM por patamar (Iniciante → Lenda)."
            : "Nenhum grant mecânico — apenas vínculo narrativo."}
        </p>
      </div>
    </div>
  );
}
