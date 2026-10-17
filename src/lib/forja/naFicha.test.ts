import { describe, it, expect } from "vitest";
import {
  aprovacaoDaCopia,
  disponiveis,
  idDoConteudo,
  versaoNova,
  type ConteudoNaFicha,
  type ForjaDaFicha,
} from "./naFicha";

const conteudo = (o: Partial<ConteudoNaFicha>): ConteudoNaFicha => ({
  id: "c1", kind: "poder", name: "Poder", description: "", payload: {}, version: 1, meu: false, mesas: [], ...o,
});

describe("idDoConteudo", () => {
  it("tira o prefixo do poder", () => {
    expect(idDoConteudo("forja:abc")).toBe("abc");
    expect(idDoConteudo("abc")).toBe("abc");
  });
});

describe("disponiveis", () => {
  const forja: ForjaDaFicha = {
    mesasDoHeroi: ["m1"],
    conteudos: [
      conteudo({ id: "meu", name: "Zeta", meu: true }),
      conteudo({ id: "aprovado", name: "Alfa", mesas: [{ mesaId: "m1", status: "aprovado", versaoAprovada: 1 }] }),
      conteudo({ id: "pendente", name: "Beta", mesas: [{ mesaId: "m1", status: "proposto", versaoAprovada: null }] }),
      conteudo({ id: "recusado", name: "Gama", mesas: [{ mesaId: "m1", status: "recusado", versaoAprovada: null }] }),
      // Editado depois de aprovado: a fila voltou a "proposto", mas a v1 segue aprovada.
      conteudo({ id: "reeditado", name: "Delta", version: 2, mesas: [{ mesaId: "m1", status: "proposto", versaoAprovada: 1 }] }),
      conteudo({ id: "item", kind: "item", name: "Espada", meu: true }),
    ],
  };

  it("meus + aprovados na mesa; pendente e recusado de outro ficam de fora", () => {
    expect(disponiveis(forja, "poder").map((c) => c.id)).toEqual(["aprovado", "reeditado", "meu"]);
  });

  it("filtra pelo tipo", () => {
    expect(disponiveis(forja, "item").map((c) => c.id)).toEqual(["item"]);
  });
});

describe("aprovacaoDaCopia", () => {
  it("herói fora de mesa não tem selo", () => {
    expect(aprovacaoDaCopia({ mesasDoHeroi: [], conteudos: [] }, "x", 1)).toBe("sem-mesa");
  });

  it("aprovada se a mesa aprovou esta versão ou uma mais nova", () => {
    const forja: ForjaDaFicha = {
      mesasDoHeroi: ["m1"],
      conteudos: [conteudo({ id: "c", version: 3, mesas: [{ mesaId: "m1", status: "proposto", versaoAprovada: 2 }] })],
    };
    expect(aprovacaoDaCopia(forja, "c", 1)).toBe("aprovado");
    expect(aprovacaoDaCopia(forja, "c", 2)).toBe("aprovado");
    expect(aprovacaoDaCopia(forja, "c", 3)).toBe("nao-aprovado");
  });

  it("conteúdo que a ficha não enxerga mais conta como não aprovado", () => {
    expect(aprovacaoDaCopia({ mesasDoHeroi: ["m1"], conteudos: [] }, "apagado", 1)).toBe("nao-aprovado");
  });

  it("meu, mas nunca proposto na mesa: não aprovado", () => {
    const forja: ForjaDaFicha = { mesasDoHeroi: ["m1"], conteudos: [conteudo({ id: "c", meu: true })] };
    expect(aprovacaoDaCopia(forja, "c", 1)).toBe("nao-aprovado");
  });
});

describe("versaoNova", () => {
  const forja: ForjaDaFicha = { mesasDoHeroi: [], conteudos: [conteudo({ id: "c", version: 3 })] };

  it("só quando o conteúdo é mais novo que a cópia", () => {
    expect(versaoNova(forja, "c", 2)?.version).toBe(3);
    expect(versaoNova(forja, "c", 3)).toBeNull();
    expect(versaoNova(forja, "sumiu", 1)).toBeNull();
  });
});
