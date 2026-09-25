"use client";

// Switch sol/lua. Lê o estado real do <html> só após montar (evita
// mismatch de hidratação: o server não conhece o localStorage).
import { useState } from "react";
import { useMontado } from "../../hooks/useMontado";
import { THEME_KEY, nextTheme, resolveTheme, type Theme } from "../../lib/theme";

export function ThemeToggle() {
  const mounted = useMontado();
  // null = ainda não clicou: vale o que o script inline do layout pôs no
  // <html>. Ler o DOM no render é seguro porque só acontece já montado.
  const [escolhido, setTheme] = useState<Theme | null>(null);
  const theme: Theme =
    escolhido ?? (mounted ? resolveTheme(document.documentElement.dataset.theme ?? null) : "light");

  function toggle() {
    const next = nextTheme(theme);
    setTheme(next);
    if (next === "dark") {
      document.documentElement.dataset.theme = "dark";
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      // Claro é o default (ausência da chave) — só "dark" é persistido.
      if (next === "dark") localStorage.setItem(THEME_KEY, next);
      else localStorage.removeItem(THEME_KEY);
    } catch {
      /* localStorage indisponível (modo privado) — o toggle ainda funciona na sessão */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface2 text-sm transition-colors hover:border-brand/50"
    >
      {/* Antes de montar, renderiza o sol (default claro) — igual ao SSR */}
      <span aria-hidden>{mounted && theme === "dark" ? "☾" : "☀"}</span>
    </button>
  );
}
