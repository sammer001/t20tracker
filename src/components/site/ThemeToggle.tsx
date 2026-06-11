"use client";

// Switch sol/lua. Lê o estado real do <html> só após montar (evita
// mismatch de hidratação: o server não conhece o localStorage).
import { useEffect, useState } from "react";
import { THEME_KEY, nextTheme, type Theme } from "../../lib/theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  function toggle() {
    const next = nextTheme(theme);
    setTheme(next);
    if (next === "dark") {
      document.documentElement.dataset.theme = "dark";
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      localStorage.setItem(THEME_KEY, next);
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
