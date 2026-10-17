"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CabecalhoDoPasso, PassoDoWizard, RodapeDoPasso } from "./passo/PassoDoWizard";

// Passo de "lista + detalhe" (Raça, Classe, Devoção, Origem). A lista rola com
// a página; no desktop o detalhe gruda ao lado, abaixo do menu, pra continuar
// à vista enquanto se percorre a lista.
export function SelectionStepLayout({
  stageLabel,
  title,
  characterSummary,
  counter,
  list,
  detail,
  confirm,
  onBack,
  selecionado,
}: {
  /** Nome da etapa ("Raça"): vira o sobretítulo "Criação · Raça". */
  stageLabel: string;
  title: string;
  characterSummary?: string;
  counter?: ReactNode;
  list: ReactNode;
  detail: ReactNode;
  confirm: { label: string; disabled: boolean; onConfirm: () => void; helper?: string };
  /** Etapa anterior no trilho — omitir na primeira etapa. */
  onBack?: () => void;
  /** Opção escolhida. No celular, trocar de opção rola até o detalhe: ele
   *  fica embaixo da lista inteira, e sem isso o toque parecia não fazer nada. */
  selecionado?: string | null;
}) {
  const detalheRef = useRef<HTMLDivElement>(null);
  const anterior = useRef(selecionado);

  useEffect(() => {
    if (selecionado && selecionado !== anterior.current && window.matchMedia("(max-width: 1023px)").matches) {
      detalheRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    anterior.current = selecionado;
  }, [selecionado]);

  return (
    <PassoDoWizard
      cabecalho={<CabecalhoDoPasso sobretitulo={`Criação · ${stageLabel}`} titulo={title} resumo={characterSummary} />}
      rodape={
        <RodapeDoPasso
          onBack={onBack}
          info={counter}
          ajuda={confirm.helper}
          confirmar={{ rotulo: confirm.label, desabilitado: confirm.disabled, onConfirm: confirm.onConfirm }}
        />
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
        <div className="min-w-0">{list}</div>
        <div
          ref={detalheRef}
          className="min-w-0 scroll-mt-[calc(var(--topo-fixo,4rem)+1rem)] lg:sticky lg:top-[calc(var(--topo-fixo,4rem)+1.5rem)] lg:max-h-[calc(100dvh-var(--topo-fixo,4rem)-9rem)] lg:overflow-y-auto lg:pr-1"
        >
          {detail}
        </div>
      </div>
    </PassoDoWizard>
  );
}
