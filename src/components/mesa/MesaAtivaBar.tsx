"use client";

// Faixa fina de "você ainda está na mesa X", visível FORA da sala. Sem ela, a
// presença que sobrevive à navegação viraria uma pegadinha: o jogador aparece
// on-line pro grupo enquanto lê uma regra, sem nada na tela dizendo isso e sem
// como desligar. Aqui ele vê, volta pra sala num clique ou sai de vez.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { useMesaSala } from "./MesaSalaProvider";
import { estaDentroDaSala } from "@/lib/mesa/mesaAtiva";
import { frasePresenca, resumirPresenca } from "@/lib/mesa/presence";

export function MesaAtivaBar() {
  const { mesaId, mesa, roster, presencas, sair } = useMesaSala();
  const pathname = usePathname();

  const resumo = useMemo(
    () => resumirPresenca(roster.map((r) => r.user_id), presencas),
    [roster, presencas]
  );

  // Dentro da sala a própria página já diz tudo isso — a barra seria eco.
  if (!mesaId || estaDentroDaSala(pathname, mesaId)) return null;

  return (
    <div className="border-b border-line bg-surface2">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-6 py-2 text-sm">
        <span className="flex items-center gap-1.5 font-medium text-ink">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-ok" aria-hidden="true" />
          Na mesa{mesa.nome ? `: ${mesa.nome}` : ""}
        </span>
        <span className="text-inkSoft">{frasePresenca(resumo)}</span>
        <span className="ml-auto flex items-center gap-3">
          <Link href={`/mesas/${mesaId}`} className="font-medium text-brand hover:underline">
            Abrir sala
          </Link>
          <button
            onClick={sair}
            title="Você continua na campanha — só deixa de aparecer on-line pro grupo nesta aba."
            className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-inkSoft transition-colors hover:border-brand/40 hover:text-brand"
          >
            Sair da sala
          </button>
        </span>
      </div>
    </div>
  );
}
