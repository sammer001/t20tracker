"use client";

// Código de convite da mesa, com botão de copiar. O rótulo antes era
// `text-surface` sobre fundo claro: invisível no tema claro.

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function InviteCode({ code }: { code: string }) {
  const [copiado, setCopiado] = useState(false);

  function copiar() {
    navigator.clipboard.writeText(code).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line bg-surface px-4 py-3">
      <div>
        <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-inkSoft">Código de convite</p>
        <p className="mt-0.5 font-mono text-xl tracking-[0.3em] text-ink">{code}</p>
      </div>
      <button
        type="button"
        onClick={copiar}
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 font-sans text-xs font-semibold text-ink transition-colors hover:border-inkSoft"
      >
        {copiado ? <Check className="h-3.5 w-3.5 text-ok" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
        {copiado ? "Copiado" : "Copiar"}
      </button>
    </div>
  );
}
