"use client";

// Confirmação de ação destrutiva DENTRO da página, em dois passos.
//
// Existe porque window.confirm() falha calado: navegador bloqueia diálogo em
// iframe (preview embutido), ou depois que a página abriu vários, e a chamada
// simplesmente devolve `false`. Pro código isso é indistinguível de "o usuário
// cancelou" — o botão vira um botão que não faz nada, sem erro nenhum.
// Também não dava pra pegar com Playwright, que descarta diálogos por padrão:
// o teste via o mesmo "não acontece nada" e passava.
//
// Aqui o segundo passo é HTML comum: funciona em qualquer contexto, dá pra
// testar, e ainda deixa a consequência escrita na tela em vez de num popup.

import { useEffect, useRef, useState } from "react";

/** Volta ao estado inicial se a pessoa se distrair. */
const DESISTIR_APOS_MS = 6000;

export function BotaoConfirmar({
  onConfirmar,
  children,
  pergunta = "Confirmar?",
  confirmar = "Sim, apagar",
  cancelar = "Cancelar",
  disabled = false,
  className = "",
  "aria-label": ariaLabel,
}: {
  onConfirmar: () => void;
  children: React.ReactNode;
  /** O que está em jogo — aparece no lugar do botão, não num popup. */
  pergunta?: string;
  confirmar?: string;
  cancelar?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const [perguntando, setPerguntando] = useState(false);
  const confirmarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!perguntando) return;
    confirmarRef.current?.focus();
    const desistir = setTimeout(() => setPerguntando(false), DESISTIR_APOS_MS);
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPerguntando(false);
    };
    document.addEventListener("keydown", aoTeclar);
    return () => {
      clearTimeout(desistir);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [perguntando]);

  if (!perguntando) {
    return (
      <button
        type="button"
        onClick={() => setPerguntando(true)}
        disabled={disabled}
        aria-label={ariaLabel}
        className={className}
      >
        {children}
      </button>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label={pergunta}>
      <span className="text-xs text-inkSoft">{pergunta}</span>
      <button
        ref={confirmarRef}
        type="button"
        onClick={() => {
          setPerguntando(false);
          onConfirmar();
        }}
        disabled={disabled}
        className="rounded-lg border border-alert2/40 bg-alert2/10 px-2.5 py-1 text-sm font-medium text-alert2 transition-colors hover:bg-alert2/20 disabled:opacity-50"
      >
        {confirmar}
      </button>
      <button
        type="button"
        onClick={() => setPerguntando(false)}
        className="rounded-lg border border-line px-2.5 py-1 text-sm text-inkSoft transition-colors hover:text-ink"
      >
        {cancelar}
      </button>
    </span>
  );
}
