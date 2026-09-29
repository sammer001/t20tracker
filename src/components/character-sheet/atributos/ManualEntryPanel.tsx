"use client";

// Modo "Inserir Manual": transcrever uma ficha pronta, sem orçamento.

import { MANUAL_MAX, MANUAL_MIN, parseManual } from "../../../lib/character/attributeEntry";
import { modFinal, ATTRS, type BuyValues } from "./regras";
import { type AttributeKey } from "../../../types/index";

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

export function ManualEntryPanel({ values, raceBonus, onChange }: ManualEntryPanelProps) {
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
