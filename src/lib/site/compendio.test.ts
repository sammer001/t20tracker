import { describe, expect, it } from "vitest";
import { CATEGORIAS, categoriaPorSlug, filtrar, normalizar, paginar, POR_PAGINA } from "./compendio";

describe("compêndio", () => {
  it("cada categoria tem entradas com chave única", () => {
    for (const c of CATEGORIAS) {
      const e = c.entradas();
      expect(e.length, c.slug).toBeGreaterThan(0);
      expect(new Set(e.map((x) => x.chave)).size, c.slug).toBe(e.length);
    }
  });

  it("os slugs batem com o registro", () => {
    expect(categoriaPorSlug("magias")?.titulo).toBe("Magias");
    expect(categoriaPorSlug("nao-existe")).toBeUndefined();
  });

  it("busca ignora acento e caixa", () => {
    expect(normalizar("Mísseis")).toBe("misseis");
    const magias = categoriaPorSlug("magias")!.entradas();
    expect(filtrar(magias, { q: "bola de fogo" }).map((m) => m.nome)).toContain("Bola de Fogo");
  });

  it("acerto no nome vem antes de acerto só no texto", () => {
    const itens = categoriaPorSlug("itens")!.entradas();
    const r = filtrar(itens, { q: "espada" });
    const primeiroSoTexto = r.findIndex((e) => !normalizar(e.nome).includes("espada"));
    if (primeiroSoTexto >= 0) {
      expect(r.slice(primeiroSoTexto).every((e) => !normalizar(e.nome).includes("espada"))).toBe(true);
    }
  });

  it("facetas filtram: magia 'ambas' aparece nas duas tradições", () => {
    const magias = categoriaPorSlug("magias")!.entradas();
    const arcanas = filtrar(magias, { facetas: { tradicao: "arcana" } });
    const divinas = filtrar(magias, { facetas: { tradicao: "divina" } });
    expect(arcanas.length + divinas.length).toBeGreaterThan(magias.length);
    expect(filtrar(magias, { facetas: { circulo: "3" } }).every((m) => m.chips.includes("3º círculo"))).toBe(true);
  });

  it("paginar limita e prende a página no intervalo", () => {
    const lista = Array.from({ length: POR_PAGINA * 2 + 1 }, (_, i) => i);
    expect(paginar(lista, 1).itens).toHaveLength(POR_PAGINA);
    expect(paginar(lista, 99).pagina).toBe(3);
    expect(paginar(lista, NaN).pagina).toBe(1);
  });
});
