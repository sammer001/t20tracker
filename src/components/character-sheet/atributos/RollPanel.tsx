"use client";

// Modo "Rolagem de Dados": 4d6 descartando o menor, e distribuir o pool.

import { dndMod, modFinal, ATTRS, rollQuality, rollColor, type Assignment } from "./regras";
import { type AttributeKey } from "../../../types/index";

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

export function DiceRollPanel({ pool, assignment, raceBonus, onRoll, onAssign, usedIndices }: DiceRollPanelProps) {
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
