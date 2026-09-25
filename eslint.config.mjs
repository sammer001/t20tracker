// ============================================================
// ESLINT — flat config
// ============================================================
// O projeto tinha `eslint-config-next` instalado e NENHUM arquivo de
// configuração, então `npm run lint` nunca chegou a analisar uma linha. E não
// bastava criar um .eslintrc: no Next 16 o `next lint` foi removido e o
// `eslint-config-next` já É flat config (pede ESLint 9). A dupla eslint@8 +
// config-next@16 quebrava ao CARREGAR o config, antes de qualquer regra.

import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "next-env.d.ts",
      "prisma/**",
      "supabase/**",
      "public/**",
    ],
  },
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      // Descarte intencional se chama `_` — padrão usado no motor (o
      // `_exhaustive: never` dos switches, por exemplo).
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" },
      ],
    },
  },
];

export default config;
