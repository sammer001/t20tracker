"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  DICE_MAX_COUNT,
  DICE_MOD_LIMIT,
  DICE_SIDES,
  diceNotation,
  rollDice,
  type DieSides,
} from "../../lib/dice";
import { rollId, type RollEntry } from "./SkillsRollPanel";
import { useSheetReadOnly } from "./sheetMode";

// ============================================================
// ROLAGEM LIVRE — "rola um d6 aí"
// ============================================================
//
// Tudo que a ficha rolava até aqui saía de alguma coisa cadastrada: perícia,
// ataque de arma, dano de magia. Quando o mestre pede uma rolagem que não é
// nada disso — um d6 pra ver quem começa, um d100 de tabela — não havia onde,
// e a mesa inteira ia pro rolador do Google.
//
// Sem modificador de ficha entrando escondido: o que sai daqui é exatamente a
// notação que está escrita na tela. Modificador, quando tem, é o que a pessoa
// digitou — e ele aparece na conta.

const PRESETS: DieSides[] = [...DICE_SIDES];

export function DiceRollPanel({ pushRoll }: { pushRoll?: (e: RollEntry) => void }) {
  const readOnly = useSheetReadOnly();
  const reduce = useReducedMotion();

  const [sides, setSides] = useState<DieSides>(20);
  const [count, setCount] = useState(1);
  const [mod, setMod] = useState(0);
  const [ultima, setUltima] = useState<ReturnType<typeof rollDice> | null>(null);
  // Contador de rolagens: é a chave da animação do resultado. Sem ele, rolar o
  // MESMO valor duas vezes seguidas não dava sinal nenhum de que a segunda
  // rolagem aconteceu (o React via a mesma árvore e não reanimava nada).
  const [seq, setSeq] = useState(0);

  const notation = diceNotation(count, sides, mod);
  // 20/1 natural só faz sentido num d20 solitário — em "3d20" não existe "o"
  // dado natural, e marcar o primeiro seria inventar regra.
  const nat =
    ultima && count === 1 && sides === 20
      ? ultima.rolls[0] === 20
        ? "crit"
        : ultima.rolls[0] === 1
        ? "fail"
        : null
      : null;

  function rolar() {
    if (readOnly) return;
    const resultado = rollDice(count, sides, mod);
    setUltima(resultado);
    setSeq((n) => n + 1);
    // Entra no MESMO histórico das outras rolagens: pra quem joga é tudo "a
    // última coisa que rolei", e separar em dois logs só faria procurar em dois.
    pushRoll?.({
      kind: "dano",
      id: rollId(resultado.notation),
      label: resultado.notation,
      dice: resultado.notation,
      rolls: resultado.rolls,
      flat: resultado.flat,
      total: resultado.total,
      detail: "livre",
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
          Dado
        </p>
        <div className="grid grid-cols-4 gap-2">
          {PRESETS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sides === s}
              onClick={() => setSides(s)}
              className={`min-h-11 rounded-xl border text-sm font-serif font-bold transition-colors ${
                sides === s
                  ? "border-brand bg-brand text-surface"
                  : "border-line bg-surface text-ink hover:border-brand hover:text-brand"
              }`}
            >
              d{s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stepper
          label="Quantidade"
          value={count}
          min={1}
          max={DICE_MAX_COUNT}
          onChange={setCount}
          format={(v) => `${v}`}
        />
        <Stepper
          label="Modificador"
          value={mod}
          min={-DICE_MOD_LIMIT}
          max={DICE_MOD_LIMIT}
          onChange={setMod}
          format={(v) => (v > 0 ? `+${v}` : `${v}`)}
        />
      </div>

      <button
        type="button"
        onClick={rolar}
        disabled={readOnly}
        className="w-full min-h-14 rounded-xl bg-brand text-surface font-serif font-bold text-base tracking-wide transition-all hover:bg-brandDark active:scale-[0.99] disabled:opacity-35 disabled:cursor-not-allowed"
      >
        Rolar {notation}
      </button>

      <AnimatePresence mode="wait">
        {ultima && (
          <motion.div
            key={seq}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.12 : 0.2 }}
            className="rounded-xl border border-line bg-canvas p-4 text-center"
          >
            <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans">
              {ultima.notation}
            </p>
            <p
              className={`text-4xl font-bold tabular-nums leading-tight ${
                nat === "crit" ? "text-ok" : nat === "fail" ? "text-alert2" : "text-brand"
              }`}
            >
              {ultima.total}
            </p>
            {nat && (
              <p
                className={`text-[10px] font-sans font-semibold uppercase tracking-wider ${
                  nat === "crit" ? "text-ok" : "text-alert2"
                }`}
              >
                {nat === "crit" ? "20 natural" : "1 natural"}
              </p>
            )}
            {/* A conta aberta: com 5 dados na mesa, ver só o total não deixa
                ninguém conferir o que caiu. */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
              {ultima.rolls.map((d, i) => (
                <span
                  key={i}
                  className="inline-flex h-7 min-w-7 items-center justify-center rounded-md border border-line bg-surface px-1.5 text-xs font-sans tabular-nums text-ink"
                >
                  {d}
                </span>
              ))}
              {ultima.flat !== 0 && (
                <span className="text-xs font-sans text-inkSoft tabular-nums">
                  {ultima.flat > 0 ? `+${ultima.flat}` : ultima.flat}
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {readOnly && (
        <p className="text-[10px] font-sans text-inkSoft text-center">
          Ficha em consulta — o mestre não rola os dados do jogador.
        </p>
      )}
    </div>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans font-semibold text-center">
        {label}
      </p>
      <div className="mt-1.5 flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= min}
          aria-label={`Diminuir ${label.toLowerCase()}`}
          className="h-11 w-11 rounded-lg border border-line text-inkSoft font-bold text-xl leading-none transition-all disabled:opacity-25 disabled:cursor-not-allowed enabled:hover:border-pv enabled:hover:text-pv enabled:active:scale-95"
        >
          −
        </button>
        <span className="text-xl font-bold tabular-nums text-ink">{format(value)}</span>
        <button
          type="button"
          onClick={() => onChange(clamp(value + 1))}
          disabled={value >= max}
          aria-label={`Aumentar ${label.toLowerCase()}`}
          className="h-11 w-11 rounded-lg border border-line text-inkSoft font-bold text-xl leading-none transition-all disabled:opacity-25 disabled:cursor-not-allowed enabled:hover:border-ok enabled:hover:text-ok enabled:active:scale-95"
        >
          +
        </button>
      </div>
    </div>
  );
}
