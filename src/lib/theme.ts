// ============================================================
// TEMA CLARO/ESCURO — util puro (testável; sem DOM)
// ============================================================
//
// O tema vive como atributo `data-theme` no <html>: ausente = claro
// (default do projeto), "dark" = escuro. globals.css flipa os tokens.
// Persistência em localStorage sob THEME_KEY; o bootstrap inline no
// layout lê ANTES do paint (zero flash).

export type Theme = "light" | "dark";

export const THEME_KEY = "t20-theme";

// Qualquer valor que não seja exatamente "dark" cai no claro — à prova
// de lixo em localStorage.
export function resolveTheme(stored: string | null): Theme {
  return stored === "dark" ? "dark" : "light";
}

export function nextTheme(t: Theme): Theme {
  return t === "dark" ? "light" : "dark";
}
