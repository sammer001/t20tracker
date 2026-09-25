"use client";

import { useState, useMemo } from "react";
import { useCharacterStore } from "../../store/character-store";
import { CharacterStatsDisplay } from "./CharacterStatsDisplay";
import { WizardBackButton } from "./WizardBackButton";
import type { AttributeKey } from "../../types/index";
import {
  MANUAL_MAX,
  MANUAL_MIN,
  clampManual,
  fromStoreValue,
  parseManual,
  toStoreValue,
} from "../../lib/character/attributeEntry";

// ─────────────────────────────────────────────────────────────
// ESCALA T20 vs. STORE
//
// O Zustand guarda atributos em escala D&D (10 = médio, +0 mod).
// O sistema de Compra por Pontos do T20 usa escala própria:
//   T20 value   → D&D score   → modificador
//   -1          →  8          →  -1
//    0          → 10          →   0
//    1          → 12          →  +1
//    2          → 14          →  +2
//    3          → 16          →  +3
//    4          → 18          →  +4
// Fórmula de conversão: storeValue = t20Value * 2 + 10
//
// O sistema de Rolagem (4d6) gera valores já em escala D&D (3–18)
// e os salva diretamente — sem conversão.
//
// A entrada MANUAL usa a mesma conversão da compra por pontos (o jogador
// digita o atributo T20), sem orçamento e sem sorteio: é pra quem fechou a
// ficha fora do app — na mesa, num gerador, no papel — e só quer transcrever.
// ─────────────────────────────────────────────────────────────

const TOTAL_POINTS = 10;
const MIN_BUY = -1;
const MAX_BUY = 4;

// Custo incremental para ir de `valor` para `valor + 1` (T20 Jogo do Ano)
const STEP_COST: Record<number, number> = {
  [-1]: 2, // -1 → 0 custa 2 pts
  [ 0]: 1, //  0 → 1 custa 1 pt
  [ 1]: 1, //  1 → 2 custa 1 pt
  [ 2]: 2, //  2 → 3 custa 2 pts
  [ 3]: 3, //  3 → 4 custa 3 pts
};

// Modificador a partir de um score 3–18 (a rolagem 4d6 gera score; a tabela
// do T20 é a mesma fórmula).
const dndMod = (score: number): number => Math.floor((score - 10) / 2);

// Atributo final = modificador base + bônus de raça. O bônus de raça é da
// escala do T20 (Anão: Con +2 é +2 no MODIFICADOR), então soma depois de
// converter — somá-lo ao score e converter depois cortava pela metade:
// Anão com Con 0 aparecia +1, e Sab 0 com +1 de raça aparecia +0.
const modFinal = (modBase: number, bonusDeRaca: number): number => modBase + bonusDeRaca;

// ─── Definição dos atributos ──────────────────────────────
const ATTRS: { key: AttributeKey; label: string; abbr: string }[] = [
  { key: "str", label: "Força",        abbr: "FOR" },
  { key: "dex", label: "Destreza",     abbr: "DES" },
  { key: "con", label: "Constituição", abbr: "CON" },
  { key: "int", label: "Inteligência", abbr: "INT" },
  { key: "wis", label: "Sabedoria",    abbr: "SAB" },
  { key: "cha", label: "Carisma",      abbr: "CAR" },
];

// ─── Utilitários de rolagem ───────────────────────────────
function roll4d6DropLowest(): number {
  const dice = Array.from({ length: 4 }, () => Math.ceil(Math.random() * 6));
  dice.sort((a, b) => a - b);
  return dice.slice(1).reduce((sum, n) => sum + n, 0);
}

function generatePool(): number[] {
  return Array.from({ length: 6 }, roll4d6DropLowest).sort((a, b) => b - a);
}

function rollQuality(v: number): string {
  if (v >= 16) return "Excelente";
  if (v >= 13) return "Bom";
  if (v >= 10) return "Médio";
  if (v >= 8)  return "Regular";
  return "Fraco";
}
function rollColor(v: number): string {
  if (v >= 16) return "text-ok";
  if (v >= 13) return "text-brand";
  if (v >= 10) return "text-ink";
  if (v >= 8)  return "text-inkSoft";
  return "text-pv";
}

// ─── Tipos ────────────────────────────────────────────────
type Mode = "buy" | "roll" | "manual";
type BuyValues  = Record<AttributeKey, number>;
type Assignment = Record<AttributeKey, number | null>; // índice do pool ou null

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "buy",    label: "Compra por Pontos", hint: "Estratégico · Balanceado" },
  { id: "roll",   label: "Rolagem de Dados",  hint: "4d6 descarta o menor" },
  { id: "manual", label: "Inserir Manual",    hint: "Já tenho os valores" },
];

const INIT_BUY: BuyValues    = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
const INIT_ASS: Assignment   = { str: null, dex: null, con: null, int: null, wis: null, cha: null };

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
  return (
    <div className="min-h-screen bg-canvas text-ink font-serif px-4 py-12">
      <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-6 items-start">
      {/* ── Painel lateral: stats reativos ───────────────
          No mobile ele vai DEPOIS (order-2): empilhado antes, jogava a tarefa
          principal — escolher/digitar os atributos — inteira abaixo da dobra,
          e quem abria a tela via só um resumo de PV/PM sem nenhum controle. */}
      <aside className="order-2 lg:order-1 w-full lg:w-72 lg:sticky lg:top-8 shrink-0">
        <CharacterStatsDisplay />
      </aside>
      <div className="order-1 lg:order-2 w-full max-w-2xl flex-1">

        {/* Cabeçalho */}
        <div className="mb-8">
          <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-2">
            {eyebrow}
          </p>
          <h2 className="text-3xl font-bold text-brand">{heading}</h2>
          {character && (
            <p className="text-inkSoft font-sans text-sm mt-1">
              {character.name} · {character.race.name} ·{" "}
              {character.classes.map((c) => c.class.name).join(" / ")}
            </p>
          )}
        </div>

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
              <div className={`text-sm font-sans font-bold ${mode === id ? "text-surface" : "text-inkSoft"}`}>
                {label}
              </div>
              <div className={`text-[10px] font-sans mt-0.5 ${mode === id ? "text-surface/80" : "text-inkSoft"}`}>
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

        {/* Botão de confirmação + avisos */}
        <div className="sticky bottom-0 z-10 bg-canvas pt-3 pb-6 mt-6 space-y-2">
          <div className="flex gap-3">
            <WizardBackButton onBack={onBack} label={backLabel} />
            <button
              onClick={handleConfirm}
              disabled={!canConfirm}
              className="flex-1 py-3.5 bg-brand text-surface font-bold rounded-xl font-serif text-base tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark active:scale-[0.99]"
            >
              {confirmLabel}
            </button>
          </div>

          {mode === "buy" && remaining > 0 && (
            <p className="text-center text-xs font-sans text-inkSoft">
              Você ainda tem{" "}
              <span className="text-brand font-semibold">{remaining}</span>{" "}
              ponto{remaining !== 1 ? "s" : ""} para gastar
            </p>
          )}
          {mode === "roll" && pool.length > 0 && !allAssigned && (
            <p className="text-center text-xs font-sans text-pv">
              Distribua todos os 6 valores antes de confirmar
            </p>
          )}
          {mode === "manual" && (
            <p className="text-center text-xs font-sans text-inkSoft">
              Digite os valores <span className="text-brand font-semibold">base</span> — os
              bônus de raça entram por cima, sozinhos
            </p>
          )}
          {mode === "roll" && pool.length === 0 && (
            <p className="text-center text-xs font-sans text-inkSoft">
              Clique em “Rolar Atributos” para gerar os valores
            </p>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PAINEL: COMPRA POR PONTOS
// ─────────────────────────────────────────────────────────────

interface PointBuyPanelProps {
  values: BuyValues;
  remaining: number;
  raceBonus: Record<AttributeKey, number>;
  onIncrement: (k: AttributeKey) => void;
  onDecrement: (k: AttributeKey) => void;
  onReset: () => void;
}

function PointBuyPanel({ values, remaining, raceBonus, onIncrement, onDecrement, onReset }: PointBuyPanelProps) {
  const spent = TOTAL_POINTS - remaining;
  const pct = Math.max(0, Math.min(100, (spent / TOTAL_POINTS) * 100));
  const barColor = remaining < 0 ? "rgb(var(--pv))" : remaining <= 2 ? "rgb(var(--alert1))" : "rgb(var(--ok))";

  return (
    <div className="space-y-4">

      {/* Contador de pontos */}
      <div className="bg-surface border border-line rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold">
            Pontos Restantes
          </span>
          <div className="flex items-center gap-2">
            <span className={`text-2xl font-bold ${remaining < 0 ? "text-pv" : "text-brand"}`}>
              {remaining}
            </span>
            <span className="text-inkSoft font-sans text-sm font-semibold">/ {TOTAL_POINTS}</span>
            <button
              onClick={onReset}
              className="text-[10px] font-sans text-inkSoft border border-line rounded-lg px-2.5 py-1 ml-2 hover:border-line hover:text-ink transition-colors"
            >
              Resetar
            </button>
          </div>
        </div>
        <div className="h-2 bg-canvas rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: barColor }}
          />
        </div>
      </div>

      {/* Grade de atributos */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ATTRS.map(({ key, label, abbr }) => {
          const v = values[key];
          const bonus = raceBonus[key];
          // Custo do próximo incremento
          const nextCost = v < MAX_BUY ? (STEP_COST[v] ?? 0) : null;
          const canUp   = v < MAX_BUY && nextCost !== null && nextCost <= remaining;
          const canDown = v > MIN_BUY;
          // Na compra por pontos o valor já É o modificador T20.
          const finalMod   = modFinal(v, bonus);
          const modStr     = (finalMod >= 0 ? "+" : "") + finalMod;

          return (
            <div
              key={key}
              className={`bg-surface border rounded-xl p-3 flex flex-col items-center gap-2 transition-colors ${
                v === MAX_BUY
                  ? "border-line"
                  : v < 1
                  ? "border-line"
                  : "border-line"
              }`}
            >
              {/* Rótulo */}
              <div className="text-center">
                <div className="text-sm font-bold text-brand">{abbr}</div>
                <div className="text-[9px] text-inkSoft font-sans">{label}</div>
              </div>

              {/* Controles − / valor / + */}
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => onDecrement(key)}
                  disabled={!canDown}
                  aria-label={`Diminuir ${label}`}
                  className="w-8 h-8 rounded-lg border font-bold text-base flex items-center justify-center transition-all select-none
                    border-line text-inkSoft
                    disabled:opacity-25 disabled:cursor-not-allowed
                    enabled:hover:border-pv enabled:hover:text-pv enabled:hover:bg-surface2 enabled:active:scale-95"
                >
                  −
                </button>

                {/* Valor COMPRADO — é o que os ± movem e a tabela de custos
                    usa. Menor que o atributo final de propósito: quem joga
                    carrega o final para a ficha, não o comprado. */}
                <span
                  className={`text-xl font-bold w-7 text-center select-none tabular-nums ${
                    v > 1 ? "text-brand" : v < 0 ? "text-pv" : "text-ink"
                  }`}
                >
                  {v}
                </span>

                <button
                  onClick={() => onIncrement(key)}
                  disabled={!canUp}
                  aria-label={`Aumentar ${label}`}
                  className="w-8 h-8 rounded-lg border font-bold text-base flex items-center justify-center transition-all select-none
                    border-line text-inkSoft
                    disabled:opacity-25 disabled:cursor-not-allowed
                    enabled:hover:border-ok enabled:hover:text-ok enabled:hover:bg-surface2 enabled:active:scale-95"
                >
                  +
                </button>
              </div>

              {/* Dica de custo */}
              <div className="text-[9px] font-sans text-center min-h-[14px]">
                {v >= MAX_BUY ? (
                  <span className="text-ok">Máximo</span>
                ) : canUp ? (
                  <span className="text-inkSoft">
                    próx. custa {nextCost} pt{nextCost !== 1 ? "s" : ""}
                  </span>
                ) : nextCost !== null ? (
                  <span className="text-pv">sem pontos ({nextCost} pts)</span>
                ) : null}
              </div>

              {/* Atributo final — a conclusão do card, e o maior número dele.
                  Antes vinha por último, em 10px, embaixo de uma linha de
                  "Bônus raça" que quase sempre é zero: o valor que o jogador
                  de fato leva para a ficha era o menos visível do cartão.
                  O bônus de raça virou legenda, e só aparece quando existe. */}
              <div className="w-full pt-2 border-t border-line">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[9px] uppercase tracking-wider text-inkSoft font-sans">
                    Final
                  </span>
                  <span
                    className={`text-2xl font-bold leading-none tabular-nums ${
                      finalMod >= 0 ? "text-ok" : "text-pv"
                    }`}
                  >
                    {modStr}
                  </span>
                </div>
                {bonus !== 0 && (
                  <p className="mt-0.5 text-right text-[9px] font-sans text-inkSoft">
                    inclui {bonus > 0 ? "+" : ""}{bonus} de raça
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabela de custos */}
      <details className="group">
        <summary className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold cursor-pointer select-none hover:text-inkSoft transition-colors">
          Tabela de custos T20 ▾
        </summary>
        <div className="mt-2 bg-canvas border border-line rounded-xl p-3">
          <div className="grid grid-cols-5 gap-1.5">
            {[
              { from: -1, to: 0, cost: 2, note: "devolve 2 pts" },
              { from:  0, to: 1, cost: 1, note: "devolve 1 pt"  },
              { from:  1, to: 2, cost: 1 },
              { from:  2, to: 3, cost: 2 },
              { from:  3, to: 4, cost: 3 },
            ].map(({ from, to, cost }) => (
              <div
                key={`${from}-${to}`}
                className="bg-surface border border-line rounded-lg p-2 text-center"
              >
                <div className="text-[9px] font-sans text-inkSoft">
                  {from} → {to}
                </div>
                <div className="text-sm font-bold text-brand">{cost}</div>
                <div className="text-[9px] font-sans text-inkSoft">
                  pt{cost !== 1 ? "s" : ""}
                </div>
              </div>
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PAINEL: ENTRADA MANUAL
// ─────────────────────────────────────────────────────────────
// Ficha fechada fora do app (na mesa, no papel, num gerador) só precisa ser
// transcrita: nada de orçamento, nada de sorteio. O que a pessoa digita é o
// atributo BASE — o bônus de raça continua sendo do app, e aparece somado na
// linha de baixo pra ela conferir contra a ficha de origem.

interface ManualEntryPanelProps {
  values: BuyValues;
  raceBonus: Record<AttributeKey, number>;
  onChange: (key: AttributeKey, value: number) => void;
}

function ManualEntryPanel({ values, raceBonus, onChange }: ManualEntryPanelProps) {
  return (
    <div className="space-y-4">
      <div className="bg-surface border border-line rounded-xl p-4">
        <p className="text-[11px] font-sans text-inkSoft leading-relaxed">
          Digite o valor T20 de cada atributo (o modificador: <span className="text-ink">−1</span>,{" "}
          <span className="text-ink">0</span>, <span className="text-ink">+2</span>…), sem os bônus
          de raça — eles são somados automaticamente e aparecem no total de cada card.
        </p>
      </div>

      {/* Uma coluna no celular: os controles são de 44px (alvo de toque), e três
          deles lado a lado não cabem numa coluna de ~140px — estouravam o card.
          Em linha, digitar os seis valores em sequência também fica mais direto. */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ATTRS.map(({ key, label, abbr }) => {
          const v = values[key];
          const bonus = raceBonus[key];
          const finalMod = modFinal(v, bonus);

          return (
            <div key={key} className="bg-surface border border-line rounded-xl p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3 sm:flex-col sm:gap-2">
              <div className="text-left sm:text-center">
                <div className="text-sm font-bold text-brand">{abbr}</div>
                <div className="text-[9px] text-inkSoft font-sans">{label}</div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChange(key, v - 1)}
                  disabled={v <= MANUAL_MIN}
                  aria-label={`Diminuir ${label}`}
                  className="w-11 h-11 rounded-lg border border-line text-inkSoft font-bold text-xl leading-none flex items-center justify-center transition-all select-none
                    disabled:opacity-25 disabled:cursor-not-allowed
                    enabled:hover:border-pv enabled:hover:text-pv enabled:hover:bg-surface2 enabled:active:scale-95"
                >
                  −
                </button>

                <input
                  type="number"
                  inputMode="numeric"
                  min={MANUAL_MIN}
                  max={MANUAL_MAX}
                  step={1}
                  value={v}
                  aria-label={label}
                  onChange={(e) => {
                    const parsed = parseManual(e.target.value);
                    if (parsed !== null) onChange(key, parsed);
                  }}
                  className="w-16 h-11 bg-canvas border border-line text-ink rounded-lg px-1 text-center text-xl font-bold tabular-nums focus:border-brand focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => onChange(key, v + 1)}
                  disabled={v >= MANUAL_MAX}
                  aria-label={`Aumentar ${label}`}
                  className="w-11 h-11 rounded-lg border border-line text-inkSoft font-bold text-xl leading-none flex items-center justify-center transition-all select-none
                    disabled:opacity-25 disabled:cursor-not-allowed
                    enabled:hover:border-ok enabled:hover:text-ok enabled:hover:bg-surface2 enabled:active:scale-95"
                >
                  +
                </button>
              </div>
              </div>

              <div className="w-full pt-2 border-t border-line space-y-1">
                <div className="flex justify-between items-center text-[9px] font-sans">
                  <span className="text-inkSoft">Bônus raça</span>
                  <span className={bonus !== 0 ? "text-ink" : "text-inkSoft"}>
                    {bonus > 0 ? "+" : ""}{bonus}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[10px] font-sans font-semibold">
                  <span className="text-inkSoft">Total</span>
                  <span className={finalMod >= 0 ? "text-ok" : "text-pv"}>
                    {finalMod >= 0 ? "+" : ""}{finalMod}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PAINEL: ROLAGEM DE DADOS
// ─────────────────────────────────────────────────────────────

interface DiceRollPanelProps {
  pool: number[];
  assignment: Assignment;
  raceBonus: Record<AttributeKey, number>;
  onRoll: () => void;
  onAssign: (attr: AttributeKey, raw: string) => void;
  usedIndices: (except: AttributeKey) => Set<number>;
}

function DiceRollPanel({ pool, assignment, raceBonus, onRoll, onAssign, usedIndices }: DiceRollPanelProps) {
  const hasRolled = pool.length > 0;

  // Conjunto de índices já atribuídos (para sombrear os chips do pool)
  const assignedSet = new Set<number>(
    ATTRS.map(({ key }) => assignment[key]).filter((v): v is number => v !== null)
  );

  return (
    <div className="space-y-5">

      {/* Botão de rolar */}
      <button
        onClick={onRoll}
        className="w-full py-5 border-2 border-dashed border-line rounded-xl flex flex-col items-center gap-1 hover:border-brand hover:bg-surface transition-all active:scale-[0.99] group"
      >
        <span className="text-3xl group-hover:animate-spin-slow select-none">
          {hasRolled ? "↺" : "⚄"}
        </span>
        <span className="text-brand font-serif font-semibold">
          {hasRolled ? "Re-rolar Atributos" : "Rolar Atributos"}
        </span>
        <span className="text-[10px] text-inkSoft font-sans">
          4d6 · descarta o menor · 6 vezes
        </span>
      </button>

      {/* Pool de valores rolados */}
      {hasRolled && (
        <>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
              Valores rolados
            </p>
            <div className="flex gap-2 flex-wrap">
              {pool.map((val, i) => {
                const used = assignedSet.has(i);
                return (
                  <div
                    key={i}
                    className={`flex flex-col items-center justify-center bg-surface border rounded-xl w-14 h-16 transition-all duration-300 ${
                      used
                        ? "border-line opacity-30 scale-95"
                        : "border-line"
                    }`}
                  >
                    <span className={`text-xl font-bold ${used ? "text-inkSoft" : rollColor(val)}`}>
                      {val}
                    </span>
                    <span className="text-[8px] font-sans text-inkSoft">
                      {rollQuality(val)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Grade de distribuição */}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
              Distribuir valores nos atributos
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ATTRS.map(({ key, label, abbr }) => {
                const used       = usedIndices(key);
                const curIdx     = assignment[key];
                const curVal     = curIdx !== null ? pool[curIdx] : null;
                const bonus      = raceBonus[key];
                const modBase    = curVal !== null ? dndMod(curVal) : null;
                const mod        = modBase !== null ? modFinal(modBase, bonus) : null;
                const isSet      = curIdx !== null;

                return (
                  <div
                    key={key}
                    className={`bg-surface border rounded-xl p-3.5 transition-colors ${
                      isSet ? "border-line" : "border-line"
                    }`}
                  >
                    {/* Cabeçalho do card */}
                    <div className="flex items-center justify-between mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-brand">{abbr}</span>
                        <span className="text-xs text-inkSoft font-sans">{label}</span>
                      </div>
                      {curVal !== null && mod !== null && (
                        <div className="flex items-baseline gap-1.5">
                          <span className={`text-xl font-bold ${rollColor(curVal)}`}>{curVal}</span>
                          <span className={`text-xs font-semibold font-sans ${mod >= 0 ? "text-ok" : "text-pv"}`}>
                            {mod >= 0 ? "+" : ""}{mod}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Select interligado */}
                    <select
                      value={curIdx ?? ""}
                      onChange={(e) => onAssign(key, e.target.value)}
                      className="w-full bg-canvas border border-line text-ink rounded-lg px-2.5 py-2 font-sans text-sm focus:border-brand focus:outline-none transition-colors cursor-pointer"
                    >
                      <option value="">— Selecione um valor —</option>
                      {pool.map((val, i) => {
                        // Mostra: índices não usados por outros + o índice atual deste atributo
                        if (used.has(i)) return null;
                        return (
                          <option key={i} value={i}>
                            {val} — {rollQuality(val)}
                          </option>
                        );
                      })}
                    </select>

                    {/* Preview com bônus de raça */}
                    {modBase !== null && bonus !== 0 && (
                      <div className="mt-2 flex justify-between text-[9px] font-sans">
                        <span className="text-inkSoft">
                          {curVal} ({modBase >= 0 ? "+" : ""}{modBase}) {bonus > 0 ? "+" : "−"} {Math.abs(bonus)} raça
                        </span>
                        <span className={mod !== null && mod >= 0 ? "text-ok" : "text-pv"}>
                          mod {mod !== null && mod >= 0 ? "+" : ""}{mod}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Resumo do pool atribuído */}
          {assignedSet.size === 6 && (
            <div className="bg-canvas border border-line rounded-xl p-3 text-center">
              <p className="text-xs font-sans text-inkSoft">
                Todos os valores distribuídos · Confirme para prosseguir
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
