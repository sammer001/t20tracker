"use client";

// Tela de geração de atributos, usada no assistente e na edição da ficha
// salva. Os três modos moram em ./atributos/; aqui fica a troca de modo, o
// estado de cada um e a gravação na store.

import { useState, useMemo } from "react";
import { CharacterStatsDisplay } from "./CharacterStatsDisplay";
import { DiceRollPanel } from "./atributos/RollPanel";
import { ManualEntryPanel } from "./atributos/ManualEntryPanel";
import { PointBuyPanel } from "./atributos/PointBuyPanel";
import { TOTAL_POINTS, MIN_BUY, MAX_BUY, STEP_COST, ATTRS, generatePool, Mode, type BuyValues, type Assignment, MODES, INIT_BUY, INIT_ASS } from "./atributos/regras";
import { clampManual, fromStoreValue, toStoreValue } from "../../lib/character/attributeEntry";
import { type AttributeKey } from "../../types/index";
import { useCharacterStore } from "../../store/character-store";
import { CabecalhoDoPasso, PassoDoWizard, RodapeDoPasso } from "./passo/PassoDoWizard";

// ─── Componente principal ─────────────────────────────────
interface AttributeGeneratorProps {
  onConfirm: () => void;
  onBack?: () => void;
  // A MESMA tela serve ao passo do wizard e à edição da ficha já salva (ver
  // EditAttributesPanel) — só o texto do cabeçalho, o modo inicial e o rótulo
  // do botão mudam.
  initialMode?: Mode;
  eyebrow?: string;
  heading?: string;
  confirmLabel?: string;
  backLabel?: string;
}

export function AttributeGenerator({
  onConfirm,
  onBack,
  initialMode = "buy",
  eyebrow = "Criação · Atributos",
  heading = "Geração de Atributos",
  confirmLabel = "Confirmar Atributos →",
  backLabel,
}: AttributeGeneratorProps) {
  const character      = useCharacterStore((s) => s.character);
  const updateAttr     = useCharacterStore((s) => s.updateBaseAttribute);

  const [mode, setMode]           = useState<Mode>(initialMode);
  const [buyValues, setBuyValues] = useState<BuyValues>({ ...INIT_BUY });
  const [pool, setPool]           = useState<number[]>([]);
  const [assignment, setAssignment] = useState<Assignment>({ ...INIT_ASS });
  // Parte dos atributos que o personagem JÁ tem: editar uma ficha salva abre
  // com os valores dela, e no wizard (tudo 10 = +0) começa zerado.
  const [manualValues, setManualValues] = useState<BuyValues>(() => {
    const c = useCharacterStore.getState().character;
    if (!c) return { ...INIT_BUY };
    return {
      str: fromStoreValue(c.baseStr), dex: fromStoreValue(c.baseDex),
      con: fromStoreValue(c.baseCon), int: fromStoreValue(c.baseInt),
      wis: fromStoreValue(c.baseWis), cha: fromStoreValue(c.baseCha),
    };
  });

  // ─── Cálculos de compra por pontos ────────────────────
  const spentPoints = useMemo(() =>
    ATTRS.reduce((total, { key }) => {
      const v = buyValues[key];
      let cost = 0;
      if (v > 0) {
        for (let i = 0; i < v; i++) cost += STEP_COST[i] ?? 0;
      } else if (v < 0) {
        for (let i = -1; i >= v; i--) cost -= STEP_COST[i] ?? 0;
      }
      return total + cost;
    }, 0),
  [buyValues]);
  const remaining = TOTAL_POINTS - spentPoints;

  function increment(key: AttributeKey) {
    const v = buyValues[key];
    if (v >= MAX_BUY) return;
    const cost = STEP_COST[v] ?? 0;
    if (cost > remaining) return;
    const next = v + 1;
    setBuyValues((p) => ({ ...p, [key]: next }));
    updateAttr(key, toStoreValue(next));
  }

  function decrement(key: AttributeKey) {
    const v = buyValues[key];
    if (v <= MIN_BUY) return;
    const next = v - 1;
    setBuyValues((p) => ({ ...p, [key]: next }));
    updateAttr(key, toStoreValue(next));
  }

  // ─── Rolagem de dados ─────────────────────────────────
  function handleRoll() {
    setPool(generatePool());
    setAssignment({ ...INIT_ASS });
  }

  function assignPool(attr: AttributeKey, raw: string) {
    const idx = raw === "" ? null : parseInt(raw, 10);
    setAssignment((p) => ({ ...p, [attr]: idx }));
  }

  // Índices do pool já usados por OUTROS atributos
  function usedIndices(except: AttributeKey): Set<number> {
    const used = new Set<number>();
    ATTRS.forEach(({ key }) => {
      if (key !== except && assignment[key] !== null) used.add(assignment[key]!);
    });
    return used;
  }

  const allAssigned = pool.length > 0 && ATTRS.every(({ key }) => assignment[key] !== null);

  // ─── Entrada manual ───────────────────────────────────
  // Escreve na store a cada tecla: o painel lateral de stats (PV, PM, Defesa)
  // é o retorno de que o número digitado é o certo — esperar o "Confirmar"
  // deixaria a pessoa digitando às cegas.
  function setManual(key: AttributeKey, value: number) {
    const v = clampManual(value);
    setManualValues((p) => ({ ...p, [key]: v }));
    updateAttr(key, toStoreValue(v));
  }

  // ─── Bônus de raça (para preview) ─────────────────────
  const raceBonus: Record<AttributeKey, number> = {
    str: character?.race.strBonus ?? 0,
    dex: character?.race.dexBonus ?? 0,
    con: character?.race.conBonus ?? 0,
    int: character?.race.intBonus ?? 0,
    wis: character?.race.wisBonus ?? 0,
    cha: character?.race.chaBonus ?? 0,
  };

  // ─── Validação e confirmação ───────────────────────────
  // Manual não tem o que validar: o número já veio pronto de fora, e o clamp
  // do input mantém tudo dentro do que o banco aceita.
  const canConfirm = mode === "buy" ? remaining >= 0 : mode === "manual" ? true : allAssigned;

  function handleConfirm() {
    if (!canConfirm) return;
    if (mode === "buy") {
      ATTRS.forEach(({ key }) => updateAttr(key, toStoreValue(buyValues[key])));
    } else if (mode === "manual") {
      ATTRS.forEach(({ key }) => updateAttr(key, toStoreValue(manualValues[key])));
    } else {
      ATTRS.forEach(({ key }) => {
        const idx = assignment[key];
        if (idx !== null) updateAttr(key, pool[idx]);
      });
    }
    onConfirm();
  }

  // ─── Render ───────────────────────────────────────────
  const resumo = character
    ? `${character.name} · ${character.race.name} · ${character.classes.map((c) => c.class.name).join(" / ")}`
    : undefined;

  const ajuda =
    mode === "roll" && pool.length > 0 && !allAssigned
      ? "Distribua todos os 6 valores antes de confirmar"
      : mode === "roll" && pool.length === 0
        ? "Clique em “Rolar Atributos” para gerar os valores"
        : undefined;

  return (
    <PassoDoWizard
      cabecalho={<CabecalhoDoPasso sobretitulo={eyebrow} titulo={heading} resumo={resumo} />}
      rodape={
        <RodapeDoPasso
          onBack={onBack}
          rotuloVoltar={backLabel}
          info={
            mode === "buy" && remaining > 0 ? (
              <>
                <span className="font-semibold text-brand">{remaining}</span> ponto{remaining !== 1 ? "s" : ""} para gastar
              </>
            ) : mode === "manual" ? (
              <>Valores <span className="font-semibold text-ink">base</span>; a raça soma por cima</>
            ) : undefined
          }
          ajuda={ajuda}
          confirmar={{ rotulo: confirmLabel, desabilitado: !canConfirm, onConfirm: handleConfirm }}
        />
      }
    >
      <div className="flex flex-col items-start gap-6 lg:flex-row">
      {/* ── Painel lateral: stats reativos ───────────────
          No mobile ele vai DEPOIS (order-2): empilhado antes, jogava a tarefa
          principal — escolher/digitar os atributos — inteira abaixo da dobra,
          e quem abria a tela via só um resumo de PV/PM sem nenhum controle. */}
      <aside className="order-2 w-full shrink-0 lg:sticky lg:top-[calc(var(--topo-fixo,4rem)+1.5rem)] lg:order-1 lg:w-72">
        <CharacterStatsDisplay />
      </aside>
      <div className="order-1 w-full min-w-0 flex-1 lg:order-2">

        {/* Seletor de modo */}
        <div className="flex flex-col sm:flex-row bg-surface border border-line rounded-xl p-1 mb-6 gap-1">
          {MODES.map(({ id, label, hint }) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={`flex-1 py-3 rounded-lg text-center transition-all ${
                mode === id
                  ? "bg-brand shadow-inner"
                  : "border border-line sm:border-0 hover:bg-surface"
              }`}
            >
              <div className={`text-sm font-sans font-bold ${mode === id ? "text-insetInk" : "text-inkSoft"}`}>
                {label}
              </div>
              <div className={`text-[10px] font-sans mt-0.5 ${mode === id ? "text-insetInk/80" : "text-inkSoft"}`}>
                {hint}
              </div>
            </button>
          ))}
        </div>

        {/* Painel de compra por pontos */}
        {mode === "buy" && (
          <PointBuyPanel
            values={buyValues}
            remaining={remaining}
            raceBonus={raceBonus}
            onIncrement={increment}
            onDecrement={decrement}
            onReset={() => setBuyValues({ ...INIT_BUY })}
          />
        )}

        {/* Painel de entrada manual */}
        {mode === "manual" && (
          <ManualEntryPanel
            values={manualValues}
            raceBonus={raceBonus}
            onChange={setManual}
          />
        )}

        {/* Painel de rolagem */}
        {mode === "roll" && (
          <DiceRollPanel
            pool={pool}
            assignment={assignment}
            raceBonus={raceBonus}
            onRoll={handleRoll}
            onAssign={assignPool}
            usedIndices={usedIndices}
          />
        )}

      </div>
      </div>
    </PassoDoWizard>
  );
}
