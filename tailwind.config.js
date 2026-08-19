/** @type {import('tailwindcss').Config} */

// ── Tokens semânticos (fonte única) ────────────────────────────
// Cada token é um TRIPLETO RGB exposto como CSS var em globals.css
// (`--brand: 213 33 34;`). Aqui referenciamos via rgb(var(--x) / <alpha-value>)
// para que os modificadores de opacidade do Tailwind (`bg-brand/40`,
// `border-line/60`) continuem funcionando — algo impossível com hex cru.
//
// Direção visual: base clara (canvas/surface) + carmesim de marca (brand).
// Conteúdo vive sobre cards claros; cor cheia só em ações/fills, nunca como
// fundo de painel.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: ["selector", "[data-theme=\"dark\"]"],
  theme: {
    extend: {
      fontFamily: {
        serif: ["Tormenta20x", "Georgia", "serif"],
      },
      colors: {
        // Base clara
        canvas:   token("canvas"),    // #f1efec — fundo da página
        surface:  token("surface"),   // #fbfaf8 — cards
        surface2: token("surface2"),  // #f4f2ef — cards secundários / inset claro
        ink:      token("ink"),       // #211b1d — texto principal
        inkSoft:  token("inkSoft"),   // #6c6368 — texto secundário
        line:     token("line"),      // #e1ddd7 — bordas

        // Marca
        brand:     token("brand"),     // #d52122 — marca / ações primárias
        brandDark: token("brandDark"), // #a81618 — hover/pressed

        // Vitais
        pv:    token("pv"),    // #b51725 — Pontos de Vida (carmesim)
        pm:    token("pm"),    // #36d6ce — Pontos de Mana (ciano) — fill e glow
        pmInk: token("pmInk"), // #0e6b66 — variante escura do PM p/ texto sobre claro

        // Sinalização
        alert1: token("alert1"), // #f2921d — sobrecarga nível 1
        alert2: token("alert2"), // #ff2e26 — sobrecarga nível 2
        ok:     token("ok"),     // #1c5c2e — sucesso

        // Acentos de bloco (Perícias: classe vs. bônus de INT) + dock de rolagem
        accentGold:   token("accentGold"),   // #d4a853
        accentPurple: token("accentPurple"), // #6b5fd4
        accentBlue:   token("accentBlue"),   // #5b6b80 — aço/slate, botão de ataque

        // Painel escuro embutido (faixa de vitais) — onde o glow "acende"
        inset:     token("inset"),     // #1a1714 — fundo do inset escuro
        insetLine: token("insetLine"), // #38312e — bordas/trilhos dentro do inset
        insetInk:  token("insetInk"),  // #f3efea — texto claro sobre o inset
        insetSoft: token("insetSoft"), // #a79f99 — texto claro suave sobre o inset
        pmDeep:    token("pmDeep"),     // #1ba8a0 — ciano mais profundo (início do gradiente)
      },
      keyframes: {
        // Pulso bioluminescente lento e sutil da barra de Mana.
        "mana-pulse": {
          "0%, 100%": {
            boxShadow:
              "0 0 12px 2px rgba(54,214,206,0.45), 0 0 24px rgba(54,214,206,0.20)",
          },
          "50%": {
            boxShadow:
              "0 0 16px 3px rgba(54,214,206,0.65), 0 0 30px rgba(54,214,206,0.32)",
          },
        },
      },
      animation: {
        "mana-pulse": "mana-pulse 3.5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
