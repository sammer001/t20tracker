import { describe, it, expect } from "vitest";
import { THEME_KEY, resolveTheme, nextTheme } from "./theme";

describe("tema claro/escuro — util puro", () => {
  it("chave estável de localStorage", () => {
    expect(THEME_KEY).toBe("t20-theme");
  });
  it("resolve: ausência/lixo → claro (default); 'dark' → escuro", () => {
    expect(resolveTheme(null)).toBe("light");
    expect(resolveTheme("")).toBe("light");
    expect(resolveTheme("banana")).toBe("light");
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");
  });
  it("toggle alterna os dois temas", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });
});
