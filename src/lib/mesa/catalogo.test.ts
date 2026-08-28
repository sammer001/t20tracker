import { describe, it, expect } from "vitest";
import {
  LIVROS_CONHECIDOS,
  listarLivros,
  livrosBloqueados,
  livrosValidos,
  normalizarLivrosDaMesa,
} from "./catalogo";

const BASICO = "Livro Básico";
const HEROIS = "Heróis de Arton";
const DEUSES = "Deuses de Arton";

describe("livrosValidos", () => {
  it("mesa sem restrição: vale tudo o que a pessoa tem", () => {
    expect(livrosValidos([BASICO, HEROIS], null).sort()).toEqual([HEROIS, BASICO].sort());
  });

  it("mesa restrita: só o que está nos dois lados", () => {
    expect(livrosValidos([BASICO, HEROIS, DEUSES], [BASICO, HEROIS]).sort()).toEqual(
      [BASICO, HEROIS].sort()
    );
  });

  it("o mestre liberar não dá o livro pra quem não tem", () => {
    expect(livrosValidos([BASICO], [BASICO, HEROIS, DEUSES])).toEqual([BASICO]);
  });

  it("o Livro Básico entra sempre — é o núcleo, não um suplemento", () => {
    expect(livrosValidos([], null)).toEqual([BASICO]);
    expect(livrosValidos([], [HEROIS])).toEqual([BASICO]);
    expect(livrosValidos([HEROIS], [])).toEqual([BASICO]);
  });
});

describe("livrosBloqueados", () => {
  it("diz o que a mesa deixou de fora do que a pessoa tem", () => {
    expect(livrosBloqueados([BASICO, HEROIS, DEUSES], [BASICO])).toEqual([HEROIS, DEUSES]);
  });

  it("mesa sem restrição não bloqueia nada", () => {
    expect(livrosBloqueados([BASICO, HEROIS], null)).toEqual([]);
  });
});

describe("normalizarLivrosDaMesa", () => {
  it("aceita a lista do mestre", () => {
    expect(normalizarLivrosDaMesa([BASICO, HEROIS])).toEqual([BASICO, HEROIS]);
  });

  it("lista vazia ou coluna nula = sem restrição", () => {
    expect(normalizarLivrosDaMesa([])).toBeNull();
    expect(normalizarLivrosDaMesa(null)).toBeNull();
    expect(normalizarLivrosDaMesa(undefined)).toBeNull();
    expect(normalizarLivrosDaMesa("Livro Básico")).toBeNull();
  });

  it("nome desconhecido não vira restrição fantasma", () => {
    expect(normalizarLivrosDaMesa(["Livro Que Não Existe"])).toBeNull();
    expect(normalizarLivrosDaMesa([BASICO, "Tormenta 20 Deluxe"])).toEqual([BASICO]);
  });

  it("não repete", () => {
    expect(normalizarLivrosDaMesa([BASICO, BASICO, HEROIS])).toEqual([BASICO, HEROIS]);
  });

  it("todo livro conhecido é aceito", () => {
    expect(normalizarLivrosDaMesa([...LIVROS_CONHECIDOS])).toHaveLength(LIVROS_CONHECIDOS.length);
  });
});

describe("listarLivros", () => {
  it("escreve a lista em português", () => {
    expect(listarLivros([BASICO])).toBe(BASICO);
    expect(listarLivros([BASICO, HEROIS])).toBe(`${BASICO} e ${HEROIS}`);
    expect(listarLivros([BASICO, HEROIS, DEUSES])).toBe(`${BASICO}, ${HEROIS} e ${DEUSES}`);
    expect(listarLivros([])).toBe("nenhum livro");
  });
});
