"use client";

// ============================================================
// MOLDURA DOS PASSOS DO ASSISTENTE DE CRIAÇÃO
// ============================================================
// Cada passo tinha a sua: lista + detalhe com rodapé fixo (Raça, Classe,
// Devoção, Origem), coluna de resumo com botão no meio da página (Atributos),
// bloco centralizado com botão próprio (Perícias, Magias), card no centro da
// tela (Equipamento). Aqui ficam o cabeçalho e o rodapé que todos usam.
//
// Fluxo normal de página, sem `h-screen`: a altura fixa não descontava o menu
// do site, a página rolava e o rodapé com "Confirmar" caía abaixo da dobra.
// O rodapé é `sticky bottom-0`; o que precisa ficar à vista ao rolar (detalhe
// da opção, contador) usa `--topo-fixo`, a altura do menu medida pelo
// CharacterWizard.

import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { botaoPrimario, botaoSecundario } from "../../ui/estilos";

export function CabecalhoDoPasso({
  sobretitulo,
  titulo,
  resumo,
}: {
  /** "Criação · Raça" — ou "Ficha · Atributos" quando o passo é reaproveitado na ficha. */
  sobretitulo: string;
  titulo: string;
  /** "Kaelen · Elfo · Arcanista": o que já foi decidido, pra não perder o fio. */
  resumo?: string;
}) {
  return (
    <header className="mb-8">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
        {sobretitulo}
      </p>
      <h2 className="mt-2 text-balance font-serif text-3xl font-bold leading-tight text-ink md:text-4xl">{titulo}</h2>
      {resumo && <p className="mt-2 font-sans text-sm text-inkSoft">{resumo}</p>}
    </header>
  );
}

export function RodapeDoPasso({
  onBack,
  rotuloVoltar = "Voltar",
  info,
  ajuda,
  confirmar,
}: {
  /** Passo anterior; omitir no primeiro. */
  onBack?: () => void;
  rotuloVoltar?: string;
  /** Contador curto ("Benefícios 1/2") à esquerda. */
  info?: ReactNode;
  /** O que falta pra liberar o botão. Só aparece com o botão travado. */
  ajuda?: ReactNode;
  confirmar: { rotulo: string; desabilitado?: boolean; onConfirm: () => void };
}) {
  return (
    <div className="sticky bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      {/* No celular o botão de confirmar ocupa a linha inteira (order-last):
          "Voltar + contador + Confirmar" numa linha só não cabe em 390px. */}
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:px-8">
        {onBack && (
          <button type="button" onClick={onBack} className={`${botaoSecundario} shrink-0`}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            {rotuloVoltar}
          </button>
        )}
        {info && <div className="shrink-0 font-sans text-sm text-inkSoft">{info}</div>}
        {confirmar.desabilitado && ajuda && (
          <p className="order-first w-full font-sans text-xs text-inkSoft sm:order-none sm:w-auto sm:min-w-0 sm:flex-1 sm:text-right">
            {ajuda}
          </p>
        )}
        <button
          type="button"
          onClick={confirmar.onConfirm}
          disabled={confirmar.desabilitado}
          className={`${botaoPrimario} order-last w-full shrink-0 sm:order-none sm:ml-auto sm:w-auto`}
        >
          {confirmar.rotulo}
        </button>
      </div>
    </div>
  );
}

export function PassoDoWizard({
  cabecalho,
  rodape,
  children,
}: {
  cabecalho: ReactNode;
  rodape: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-[calc(100dvh-var(--topo-fixo,4rem))] flex-col bg-canvas font-sans text-ink">
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 pb-10 pt-8 md:px-8 md:pt-10">
        {cabecalho}
        {children}
      </div>
      {rodape}
    </div>
  );
}
