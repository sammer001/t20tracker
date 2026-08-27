"use client";

import { useEffect, useState } from "react";
import {
  ROTULO_PRESENCA,
  descreverPresenca,
  formatarDesde,
  type PresencaStatus,
} from "@/lib/mesa/presence";

// Ponto + rótulo. O ponto sozinho não serve: cor é informação e nem todo mundo
// enxerga verde/cinza do mesmo jeito, então o texto vai junto. No mobile, onde
// não cabe, sobra só o ponto — mas a frase inteira continua no title e no
// texto sr-only, que é o que o leitor de tela anuncia.
const ESTILO: Record<PresencaStatus, { ponto: string; texto: string; anel: string }> = {
  online:  { ponto: "bg-ok",      texto: "text-ok",      anel: "ring-ok/30" },
  ausente: { ponto: "bg-alert1",  texto: "text-alert1",  anel: "ring-alert1/30" },
  offline: { ponto: "bg-inkSoft/40", texto: "text-inkSoft", anel: "ring-line" },
};

/** Relógio de minuto em minuto — só pra "há 7 min" não congelar na tela. */
export function useMinutoAtual(): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return agora;
}

export function PresenceIndicator({
  status,
  desde,
  agora,
  nome,
  comTempo = true,
}: {
  status: PresencaStatus;
  desde: number | null;
  agora: number;
  /** Nome de quem está sendo descrito — vai pro leitor de tela. */
  nome: string;
  comTempo?: boolean;
}) {
  const estilo = ESTILO[status];
  const tempo = status === "offline" || !comTempo ? null : formatarDesde(desde, agora);
  const descricao = descreverPresenca(nome, status, desde, agora);

  return (
    <span
      title={descricao}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full text-xs font-medium sm:px-2 sm:py-0.5 sm:ring-1 ${estilo.anel} ${estilo.texto}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-2 w-2 rounded-full sm:h-1.5 sm:w-1.5 ${estilo.ponto} ${
          status === "online" ? "animate-pulse" : ""
        }`}
      />
      <span className="sr-only">{descricao}</span>
      <span aria-hidden="true" className="hidden sm:inline">
        {ROTULO_PRESENCA[status]}
        {tempo && tempo !== "agora mesmo" ? ` · ${tempo}` : ""}
      </span>
    </span>
  );
}
