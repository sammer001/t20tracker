"use client";

// Modo "Compra por Pontos": 10 pontos, custo por degrau, bônus de raça por cima.

import { TOTAL_POINTS, MIN_BUY, MAX_BUY, STEP_COST, modFinal, ATTRS, type BuyValues } from "./regras";
import { type AttributeKey } from "../../../types/index";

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

export function PointBuyPanel({ values, remaining, raceBonus, onIncrement, onDecrement, onReset }: PointBuyPanelProps) {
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
