"use client";

// Peças do dock de rolagem: o botão redondo de cada gaveta e o resultado
// compacto da última rolagem.

import { Swords } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { type RollEntry } from "../SkillsRollPanel";
import { formatModifier } from "../sheetFormat";

export function DockButton({
  label,
  Icon,
  bg,
  delay,
  onClick,
}: {
  label: string;
  Icon: typeof Swords;
  bg: string;
  delay: number;
  onClick: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 8 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 8 }}
      transition={{ duration: reduce ? 0.1 : 0.22, ease: "easeOut", delay }}
      style={{ backgroundColor: bg }}
      className="flex h-12 w-12 items-center justify-center rounded-full shadow-lg shadow-ink/15 transition-transform motion-safe:active:scale-90"
    >
      <Icon className="h-5 w-5 text-surface" strokeWidth={1.75} aria-hidden />
    </motion.button>
  );
}

// ─── Resultado + histórico compacto (reduzido do ResultCard/HistoryList
// do SkillsRollPanel — o Grimório não precisa da mesma densidade). ────────
export function CompactResult({ latest, history }: { latest: RollEntry | null; history: RollEntry[] }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      {!latest ? (
        <p className="text-inkSoft text-xs font-sans italic text-center">
          Role uma magia para ver o resultado aqui.
        </p>
      ) : (
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-serif font-bold text-ink truncate">{latest.label}</span>
            <span
              className={`text-2xl font-bold font-serif tabular-nums ${
                latest.kind === "dano"
                  ? "text-pmInk"
                  : latest.nat === "crit"
                  ? "text-ok"
                  : latest.nat === "fail"
                  ? "text-alert2"
                  : "text-brand"
              }`}
            >
              {latest.total}
            </span>
          </div>
          {/* A conta por trás do total — sem isso o jogador via só o número
              final e não tinha como conferir d20+mod ou os dados de dano. */}
          <p className="mt-0.5 text-[10px] font-sans text-inkSoft">
            {latest.kind === "d20" ? (
              <>
                d20 <span className="text-ink font-semibold tabular-nums">{latest.d20}</span>{" "}
                {formatModifier(latest.modifier)} mod
                {latest.situational !== 0 ? ` ${formatModifier(latest.situational)} sit.` : ""}
              </>
            ) : (
              <>
                {latest.dice}{" "}
                <span className="text-ink font-semibold tabular-nums">{latest.rolls.join(" + ")}</span>
                {latest.flat !== 0 ? ` ${formatModifier(latest.flat)}` : ""}
                {latest.mods?.map((m) => (
                  <span key={m.label} className="text-pmInk">
                    {" "}
                    {formatModifier(m.value)} {m.label}
                  </span>
                ))}
                {" · "}
                {latest.detail === "cura" ? "cura" : `dano · ${latest.detail}`}
              </>
            )}
          </p>
        </div>
      )}
      {history.length > 1 && (
        <ul className="mt-2 space-y-0.5 border-t border-line pt-2">
          {history.slice(1).map((h) => (
            <li key={h.id} className="flex items-center justify-between text-[10px] font-sans text-inkSoft">
              <span className="truncate">{h.label}</span>
              <span className="tabular-nums">{h.total}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
