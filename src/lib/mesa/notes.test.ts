import { describe, it, expect } from "vitest";
import {
  NOTA_CORPO_MAX,
  NOTA_TITULO_MAX,
  NotaSchema,
  ordenarNotas,
  rascunhoMudou,
  resumoDaNota,
  tituloExibido,
} from "./notes";

describe("NotaSchema", () => {
  it("aceita nota só com título ou só com corpo", () => {
    expect(NotaSchema.safeParse({ title: "Sessão 3", body: "" }).success).toBe(true);
    expect(NotaSchema.safeParse({ title: "", body: "o vilão fugiu" }).success).toBe(true);
  });

  it("recusa nota vazia (nem título nem corpo)", () => {
    expect(NotaSchema.safeParse({ title: "", body: "" }).success).toBe(false);
    expect(NotaSchema.safeParse({ title: "   ", body: "\n  " }).success).toBe(false);
  });

  it("recusa o que estouraria o check do banco", () => {
    expect(NotaSchema.safeParse({ title: "a".repeat(NOTA_TITULO_MAX + 1), body: "" }).success).toBe(false);
    expect(NotaSchema.safeParse({ title: "", body: "b".repeat(NOTA_CORPO_MAX + 1) }).success).toBe(false);
  });
});

describe("tituloExibido", () => {
  it("usa o título quando existe", () => {
    expect(tituloExibido({ title: "Sessão 3", body: "qualquer coisa" })).toBe("Sessão 3");
  });

  it("sem título, usa a primeira linha não vazia do corpo", () => {
    expect(tituloExibido({ title: "", body: "\n\n  o vilão fugiu\nmais texto" })).toBe("o vilão fugiu");
  });

  it("corta primeira linha muito longa", () => {
    const longa = "x".repeat(100);
    const t = tituloExibido({ title: "", body: longa });
    expect(t).toHaveLength(60);
    expect(t.endsWith("…")).toBe(true);
  });

  it("nota em branco ainda tem como ser reconhecida na lista", () => {
    expect(tituloExibido({ title: "  ", body: "   \n " })).toBe("Nota sem título");
  });
});

describe("resumoDaNota", () => {
  it("com título, o resumo é o corpo inteiro numa linha", () => {
    expect(resumoDaNota({ title: "Sessão 3", body: "o vilão\nfugiu" })).toBe("o vilão fugiu");
  });

  it("sem título, não repete a linha que já virou título", () => {
    expect(resumoDaNota({ title: "", body: "o vilão fugiu\npelo esgoto" })).toBe("pelo esgoto");
  });

  it("corpo vazio (ou só o título) não gera resumo", () => {
    expect(resumoDaNota({ title: "Sessão 3", body: "" })).toBe("");
    expect(resumoDaNota({ title: "", body: "linha única" })).toBe("");
  });

  it("corta no limite pedido", () => {
    expect(resumoDaNota({ title: "t", body: "y".repeat(200) }, 20)).toHaveLength(20);
  });
});

describe("ordenarNotas", () => {
  const nota = (id: string, updated_at: string) => ({ id, updated_at });

  it("mais recentes primeiro", () => {
    const ordenadas = ordenarNotas([
      nota("a", "2026-08-01T10:00:00Z"),
      nota("b", "2026-08-27T10:00:00Z"),
      nota("c", "2026-08-15T10:00:00Z"),
    ]);
    expect(ordenadas.map((n) => n.id)).toEqual(["b", "c", "a"]);
  });

  it("empate no carimbo não faz a lista dançar entre renders", () => {
    const mesmo = "2026-08-27T10:00:00Z";
    expect(ordenarNotas([nota("b", mesmo), nota("a", mesmo)]).map((n) => n.id)).toEqual(["a", "b"]);
  });

  it("não muta o array recebido", () => {
    const original = [nota("a", "2026-08-01T10:00:00Z"), nota("b", "2026-08-27T10:00:00Z")];
    ordenarNotas(original);
    expect(original.map((n) => n.id)).toEqual(["a", "b"]);
  });
});

describe("rascunhoMudou", () => {
  const nota = { title: "Sessão 3", body: "o vilão fugiu" };

  it("não salva o que não mudou", () => {
    expect(rascunhoMudou(nota, { title: "Sessão 3", body: "o vilão fugiu" })).toBe(false);
  });

  it("detecta mudança no título e no corpo", () => {
    expect(rascunhoMudou(nota, { title: "Sessão 4", body: "o vilão fugiu" })).toBe(true);
    expect(rascunhoMudou(nota, { title: "Sessão 3", body: "o vilão morreu" })).toBe(true);
  });
});
