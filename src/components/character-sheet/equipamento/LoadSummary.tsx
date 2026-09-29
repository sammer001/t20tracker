"use client";

// Resumo de carga: espaços usados, limite e sobrecarga.

// ─── Resumo de carga (espaços usados / disponíveis) ───────────
// Mostra "usados de máximo" + os espaços DISPONÍVEIS em destaque. No limite
// (zero) usa alert1 (laranja); sobrecarregado (negativo) usa alert2 (vermelho).
// Tokens literais (sem interpolação) p/ o scanner do Tailwind.
export function LoadSummary({
  used,
  max,
  className,
}: {
  used: number;
  max: number;
  className?: string;
}) {
  const available = max - used;
  const over = available < 0;     // sobrecarga real (usados > máximo)
  const tight = available <= 0;   // zero ou negativo → destaque de alerta
  const pct = max > 0 ? Math.min(100, (used / max) * 100) : 0;

  const tone = over
    ? { border: "border-alert2/50", bg: "bg-alert2/10", text: "text-alert2", bar: "bg-alert2" }
    : available === 0
    ? { border: "border-alert1/50", bg: "bg-alert1/10", text: "text-alert1", bar: "bg-alert1" }
    : { border: "border-line",      bg: "bg-canvas",     text: "text-pmInk",  bar: "bg-pm"     };

  return (
    <div className={`rounded-lg border px-3 py-2 ${tone.border} ${tone.bg} ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-2 text-[11px] font-sans">
        <span className="text-inkSoft">
          <span className="font-semibold text-ink tabular-nums">{used}</span> de{" "}
          <span className="tabular-nums">{max}</span> espaços usados
        </span>
        <span className={`font-bold tabular-nums ${tone.text}`}>
          {available} {Math.abs(available) === 1 ? "disponível" : "disponíveis"}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-surface2 overflow-hidden">
        <div
          className={`h-full rounded-full motion-safe:transition-all motion-safe:duration-500 ${tone.bar}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {tight && (
        <p className={`mt-1 text-[9px] font-sans font-semibold uppercase tracking-wider ${tone.text}`}>
          {over ? "Sobrecarregado" : "Sem espaço livre"}
        </p>
      )}
    </div>
  );
}
