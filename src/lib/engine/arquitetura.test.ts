// ============================================================
// TESTE DE ARQUITETURA — o motor não conhece o mundo de fora
// ============================================================
// `deriveCharacter` é uma função pura, e a pureza dele é o que sustenta a lei
// do homomorfismo (grants.homomorphism.test), a suíte inteira de character.test
// e a possibilidade de rodar o motor no servidor, num script de validação de
// conteúdo ou num worker.
//
// Isso já foi convenção — comentada no topo dos arquivos e confiada à memória
// de quem mexesse — e a convenção foi quebrada: `engine/character.ts` importava
// React e a store do Zustand, fechando um ciclo engine → store → engine.
// Convenção não falha sozinha; teste falha.

import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const RAIZ_DO_MOTOR = join(__dirname);

/** Todo .ts do motor que NÃO é teste — os testes podem usar o que quiserem. */
function arquivosDoMotor(dir: string): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) {
      saida.push(...arquivosDoMotor(caminho));
    } else if (nome.endsWith(".ts") && !nome.endsWith(".test.ts")) {
      saida.push(caminho);
    }
  }
  return saida;
}

// O que o motor não pode importar, e por quê.
const PROIBIDOS: { padrao: RegExp; porque: string }[] = [
  { padrao: /from\s+["']react["']/, porque: "React — o motor tem de rodar fora do render" },
  { padrao: /from\s+["'][^"']*\/store\/|from\s+["']@\/store\//, porque: "a store (ciclo engine ↔ store)" },
  { padrao: /from\s+["'][^"']*\/components\/|from\s+["']@\/components\//, porque: "componentes (inversão de camada)" },
  { padrao: /from\s+["'][^"']*\/app\/|from\s+["']@\/app\//, porque: "rotas do Next" },
];

describe("o motor de grants é um núcleo puro", () => {
  const arquivos = arquivosDoMotor(RAIZ_DO_MOTOR);

  it("encontra os arquivos do motor (guarda contra o teste virar vácuo)", () => {
    // Sem esta guarda, um erro de caminho faria o teste passar sem checar nada.
    expect(arquivos.length).toBeGreaterThan(15);
  });

  it.each(PROIBIDOS)("não importa $porque", ({ padrao, porque }) => {
    const infratores = arquivos
      .filter((f) => padrao.test(readFileSync(f, "utf8")))
      .map((f) => f.replace(process.cwd() + "/", ""));
    expect(infratores, `${porque} — importado por: ${infratores.join(", ")}`).toEqual([]);
  });
});

// ─── O contrato de dados não depende de quem o consome ─────────
// `types/grants.ts` é o contrato que conteúdo, homebrew e API escrevem; o motor
// é UM consumidor dele. Quando o contrato importava `Predicate` do motor, a
// seta apontava ao contrário: mexer no avaliador podia mudar a forma do dado.
// types/ só importa de types/.
describe("types/ é folha: não importa de lib/, store/, components/ nem app/", () => {
  const RAIZ_DOS_TIPOS = join(__dirname, "..", "..", "types");
  const arquivos = readdirSync(RAIZ_DOS_TIPOS)
    .filter((n) => n.endsWith(".ts") && !n.endsWith(".test.ts"))
    .map((n) => join(RAIZ_DOS_TIPOS, n));

  it("encontra os arquivos de tipos", () => {
    expect(arquivos.length).toBeGreaterThan(2);
  });

  it("todo import de types/ é relativo a types/", () => {
    const infratores: string[] = [];
    for (const f of arquivos) {
      for (const [, origem] of readFileSync(f, "utf8").matchAll(/from\s+["']([^"']+)["']/g)) {
        if (!origem.startsWith("./")) infratores.push(`${f.replace(process.cwd() + "/", "")} → ${origem}`);
      }
    }
    expect(infratores).toEqual([]);
  });
});
