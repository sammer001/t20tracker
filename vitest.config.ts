import { defineConfig } from "vitest/config";
import path from "node:path";

// Os testes de tests/integration falam com um Supabase DE VERDADE: precisam de
// .env.test preenchido e do banco de pé (`npm run db:test:setup`). Sem isso
// eles nem chegam a rodar — helpers.ts cria o client no escopo do módulo, então
// quebram na IMPORTAÇÃO —, e `npm test` ficava vermelho em qualquer máquina sem
// o banco: 4 arquivos falhando, 0 testes executados, enquanto os 1041 unitários
// passavam. Um vermelho que não é sinal de nada vira ruído e treina o time a
// ignorar a suíte.
//
// Por isso a suíte padrão é só a unitária, que roda offline em qualquer lugar.
// A de integração roda sob demanda por `npm run test:int`, que liga esta flag.
const comIntegracao = process.env.VITEST_INTEGRATION === "1";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    environment: "node",
    include: [
      "src/**/*.test.ts",
      ...(comIntegracao ? ["tests/integration/**/*.test.ts"] : []),
    ],
    fileParallelism: false,
  },
});
