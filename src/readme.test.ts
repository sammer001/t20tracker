// ============================================================
// O README NÃO PODE CITAR O QUE NÃO EXISTE
// ============================================================
// O README já foi reescrito uma vez por estar todo defasado: descrevia uma
// prova de conceito, citava arquivos removidos, e a primeira coisa que um
// colaborador novo lia era errada. Revisão humana não pegou — ninguém relê o
// README quando apaga um arquivo. Este teste relê.
//
// O que ele confere (o que é verificável sem interpretar prosa):
//   1. todo caminho entre crases (`lib/character/espelharVitais.ts`) existe;
//   2. todo nó da árvore de diretórios (o bloco `src/`) existe;
//   3. todo `npm run X` citado é um script do package.json.
// Números ("52 políticas") e descrições continuam sendo responsabilidade de
// quem escreve.

import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, dirname, basename } from "node:path";

const RAIZ = join(__dirname, "..");
const README = readFileSync(join(RAIZ, "README.md"), "utf8");

// O README abrevia: `lib/…` é relativo a src/, `engine/…` a src/lib/.
const BASES = [RAIZ, join(RAIZ, "src"), join(RAIZ, "src", "lib"), join(RAIZ, "docs", "superpowers")];

function globParaRegex(padrao: string): RegExp {
  const escapado = padrao.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*");
  return new RegExp(`^${escapado}$`);
}

/** Existe em alguma base? Aceita `*` no último segmento (`docs/mesa-*.md`). */
function existe(caminho: string): boolean {
  const limpo = caminho.replace(/\/$/, "");
  return BASES.some((base) => {
    if (!limpo.includes("*")) return existsSync(join(base, limpo));
    const dir = join(base, dirname(limpo));
    if (!existsSync(dir)) return false;
    const re = globParaRegex(basename(limpo));
    return readdirSync(dir).some((n) => re.test(n));
  });
}

describe("README.md", () => {
  it("todo caminho citado entre crases existe", () => {
    const citados = [...README.matchAll(/`([^`\s]+)`/g)]
      .map((m) => m[1])
      // Caminho = tem barra ou extensão de arquivo do repo. Rotas HTTP
      // (`/dev/*`, `/api/...`) começam com barra e não são arquivos.
      .filter((t) => (t.includes("/") || /\.(ts|tsx|sql|md|mjs|json|ya?ml)$/.test(t)) && !t.startsWith("/"))
      .filter((t) => !t.includes("(")); // `classSlug(cls.name)` é código, não caminho
    expect(citados.length).toBeGreaterThan(10); // guarda contra o filtro virar vácuo
    expect(citados.filter((c) => !existe(c))).toEqual([]);
  });

  it("todo nó da árvore de src/ existe", () => {
    const bloco = README.match(/```\nsrc\/\n([\s\S]*?)```/);
    expect(bloco, "árvore `src/` não encontrada no README").not.toBeNull();

    const pilha: string[] = [];
    const ausentes: string[] = [];
    let nos = 0;
    for (const linha of bloco![1].split("\n")) {
      const m = linha.match(/^([│ ]*)[├└]── ([^#]+?)\s*(#.*)?$/);
      if (!m) continue;
      const nivel = Math.round([...m[1]].length / 4);
      pilha.length = nivel;
      // "data/ · constants/" declara irmãos na mesma linha.
      // "…" é reticência de propósito ("e outros"), não um nó.
      const nomes = m[2].split(" · ").map((n) => n.trim().replace(/\/$/, "")).filter((n) => n !== "…");
      for (const nome of nomes) {
        nos++;
        const caminho = join(RAIZ, "src", ...pilha, nome);
        if (!existsSync(caminho)) ausentes.push([...pilha, nome].join("/"));
      }
      pilha.push(nomes[0] ?? "");
    }
    expect(nos).toBeGreaterThan(20);
    expect(ausentes).toEqual([]);
  });

  it("todo `npm run` citado é um script do package.json", () => {
    const scripts = Object.keys(
      (JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")) as { scripts: Record<string, string> }).scripts
    );
    const citados: string[] = [];
    // Na tabela: "`npm run dev` · `build` · `start`" — os seguintes herdam o
    // `npm run` do primeiro. Fora dela, cada `npm run X` vale sozinho.
    for (const linha of README.split("\n")) {
      if (!linha.includes("`npm run ")) continue;
      const tabela = linha.trimStart().startsWith("|");
      // Na tabela, só a coluna do comando: a descrição pode citar outras
      // coisas entre crases (`DATABASE_URL`).
      const trecho = tabela ? linha.split("|")[1] : linha;
      const spans = [...trecho.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
      for (const [i, span] of spans.entries()) {
        const m = span.match(/^npm run ([\w:-]+)/);
        if (m) citados.push(m[1]);
        else if (tabela && i > 0 && /^[\w:-]+$/.test(span) && spans[0].startsWith("npm run")) citados.push(span);
      }
    }
    expect(citados.length).toBeGreaterThan(10);
    expect(citados.filter((c) => !scripts.includes(c))).toEqual([]);
  });
});
