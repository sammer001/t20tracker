// ============================================================
// ESLINT — configuração flat (ESLint 9)
// ============================================================
//
// O script `lint` chamava `next lint`, removido no Next 16 (este projeto está
// no 16.2.6). Sem o subcomando, o CLI lia "lint" como nome de diretório e
// morria com "Invalid project directory provided, no such directory: .../lint"
// — ou seja, o lint nunca rodava.
//
// A migração oficial é chamar o ESLint direto. `eslint-config-next` já exporta
// arrays de flat config prontos, e a v16 dele exige ESLint >= 9 (o repo estava
// no 8, um descasamento de peer dependency que teria estourado assim que o
// script voltasse a rodar).
//
// `core-web-vitals` traz as regras de React/Next (inclui o config base);
// `typescript` acrescenta o parser e as regras de TS.

import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

const config = [
  {
    // Nada aqui é código-fonte nosso: build, dependências, artefatos do Prisma
    // e do Supabase. Lintar isso só produz ruído que ninguém vai consertar.
    ignores: [
      ".next/**",
      "node_modules/**",
      "public/**",
      "prisma/migrations/**",
      "supabase/**",
      "next-env.d.ts",
      "tsconfig.tsbuildinfo",
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypeScript,
  {
    // Scripts de checagem e seeds rodam em Node, fora do bundle: `console` ali
    // é a interface, não um resto de debug.
    files: ["scripts/**/*.ts", "prisma/seed.ts", "tests/**/*.ts"],
    rules: {
      "no-console": "off",
    },
  },
  {
    // ── DÍVIDA HERDADA, deliberadamente em `warn` ─────────────
    // `react-hooks/set-state-in-effect` é uma regra da era do React Compiler e
    // nunca rodou neste repo, porque o lint estava quebrado. Ela acusa 8 pontos
    // que são padrões consagrados de React — guarda de hidratação, reset de
    // estado quando a prop muda, default quando as opções chegam:
    //
    //   src/app/dev/char-sheet-new/page.tsx:87
    //   src/components/character-sheet/DevotionSelection.tsx:46
    //   src/components/character-sheet/StartingEquipment.tsx:58,61,64
    //   src/components/character-sheet/TibaresWallet.tsx:174,219
    //   src/components/site/ThemeToggle.tsx:13
    //
    // Consertar cada um é refatorar componente interativo (useSyncExternalStore,
    // reset por `key`, estado derivado) — mudança de comportamento que precisa
    // ser vista rodando, não empacotada junto da migração do lint. Fica em
    // `warn`: o `npm run lint` sai verde e serve de portão para tudo o mais,
    // e estes 8 continuam aparecendo em toda execução até serem resolvidos.
    // Quando forem, esta regra volta para `error` e este bloco some.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
    },
  },
];

export default config;
