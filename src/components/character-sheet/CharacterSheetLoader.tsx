"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import type { RaceOption, ClassOption } from "./CharacterSheet";

const CharacterSheet = dynamic(
  () =>
    import("./CharacterSheet").then((mod) => ({ default: mod.CharacterSheet })),
  {
    ssr: false,
    loading: () => <div className="min-h-screen bg-canvas" />,
  }
);

interface Props {
  races: RaceOption[];
  classes: ClassOption[];
}

export function CharacterSheetLoader({ races, classes }: Props) {
  return <CharacterSheet races={races} classes={classes} />;
}

// ─── Pré-carregar o assistente ───────────────────────────────
// O assistente vem por `dynamic(..., { ssr: false })`, então o código dele
// só começa a baixar quando /personagens/criar renderiza — o `prefetch` do
// link não o alcança (ele antecipa os dados e os componentes que a página
// declara, não um import dinâmico). No celular, isso eram ~350 KB depois do
// toque.
//
// Este import aponta para o MESMO módulo, a partir do MESMO arquivo, então o
// bundler gera o mesmo pedaço de JavaScript: baixado aqui, fica no cache e a
// página de criação o encontra pronto.
export function precarregarAssistente(): void {
  void import("./CharacterSheet");
}

/**
 * Pré-carrega o assistente quando o navegador fica ocioso. Para usar só onde
 * criar personagem é o próximo passo provável (lista vazia, jogador sem ficha
 * na mesa): em qualquer outro lugar seria banda gasta à toa no celular.
 */
export function PrecarregarAssistente() {
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(precarregarAssistente, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(precarregarAssistente, 1000);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
