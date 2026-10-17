import { describe, it, expect } from "vitest";
import { mensagemDoErroDaForja, organizarForjaDaMesa, paraPropor, type ConteudoDaMesa, type RelacaoDaMesa } from "./mesa";
import { descreverEfeito } from "./efeitos";

const conteudo = (o: Partial<ConteudoDaMesa>): ConteudoDaMesa => ({
  id: "c", ownerId: "outro", kind: "poder", name: "X", description: "", payload: {}, version: 1, ...o,
});
const relacao = (o: Partial<RelacaoDaMesa>): RelacaoDaMesa => ({
  homebrewId: "c", mesaId: "m1", status: "proposto", versaoAprovada: null, propostoPor: "outro", ...o,
});

describe("organizarForjaDaMesa", () => {
  const conteudos = [
    conteudo({ id: "p", name: "Pendente", ownerId: "ana" }),
    conteudo({ id: "a", name: "Aprovado", ownerId: "eu" }),
    conteudo({ id: "r", name: "Recusado", ownerId: "ana" }),
    conteudo({ id: "e", name: "Editado", ownerId: "ana", version: 3 }),
  ];
  const relacoes = [
    relacao({ homebrewId: "p" }),
    relacao({ homebrewId: "a", status: "aprovado", versaoAprovada: 1 }),
    relacao({ homebrewId: "r", status: "recusado" }),
    relacao({ homebrewId: "e", status: "proposto", versaoAprovada: 2 }),
    relacao({ homebrewId: "sumiu" }),
  ];
  const nomes = new Map([["ana", "Ana"]]);

  it("separa por situação e ignora conteúdo que não dá para ler", () => {
    const f = organizarForjaDaMesa({ relacoes, conteudos, nomes, meuUserId: "eu", isMestre: false });
    expect(f.pendentes.map((c) => c.conteudo.id)).toEqual(["e", "p"]);
    expect(f.aprovados.map((c) => c.conteudo.id)).toEqual(["a"]);
    expect(f.recusados.map((c) => c.conteudo.id)).toEqual(["r"]);
  });

  it("marca o que foi editado depois de aprovado", () => {
    const f = organizarForjaDaMesa({ relacoes, conteudos, nomes, meuUserId: "eu", isMestre: false });
    expect(f.pendentes.find((c) => c.conteudo.id === "e")?.editadoDepoisDeAprovado).toBe(true);
    expect(f.pendentes.find((c) => c.conteudo.id === "p")?.editadoDepoisDeAprovado).toBe(false);
  });

  it("jogador não decide; retira só o que é dele", () => {
    const f = organizarForjaDaMesa({ relacoes, conteudos, nomes, meuUserId: "eu", isMestre: false });
    expect(f.pendentes.every((c) => !c.podeDecidir)).toBe(true);
    expect(f.aprovados[0].podeRetirar).toBe(true);
    expect(f.recusados[0].podeRetirar).toBe(false);
  });

  it("mestre decide e retira qualquer um", () => {
    const f = organizarForjaDaMesa({ relacoes, conteudos, nomes, meuUserId: "mestre", isMestre: true });
    expect([...f.pendentes, ...f.aprovados, ...f.recusados].every((c) => c.podeDecidir && c.podeRetirar)).toBe(true);
  });

  it("autor: 'você', nome do roster, ou quem saiu da mesa", () => {
    const f = organizarForjaDaMesa({
      relacoes: [relacao({ homebrewId: "x" }), relacao({ homebrewId: "y" }), relacao({ homebrewId: "z" })],
      conteudos: [conteudo({ id: "x", ownerId: "eu" }), conteudo({ id: "y", ownerId: "ana" }), conteudo({ id: "z", ownerId: "fantasma" })],
      nomes, meuUserId: "eu", isMestre: false,
    });
    expect(f.pendentes.map((c) => c.autor).sort()).toEqual(["Ana", "alguém que saiu da mesa", "você"]);
  });
});

describe("paraPropor", () => {
  it("o que não está na mesa e o que foi recusado", () => {
    const meus = [conteudo({ id: "novo", name: "B" }), conteudo({ id: "rec", name: "A" }), conteudo({ id: "pend" }), conteudo({ id: "ok" })];
    const relacoes = [
      relacao({ homebrewId: "rec", status: "recusado" }),
      relacao({ homebrewId: "pend", status: "proposto" }),
      relacao({ homebrewId: "ok", status: "aprovado", versaoAprovada: 1 }),
    ];
    expect(paraPropor(meus, relacoes).map((c) => c.id)).toEqual(["rec", "novo"]);
  });
});

describe("mensagemDoErroDaForja", () => {
  it("traduz o código do RPC", () => {
    expect(mensagemDoErroDaForja({ message: "nao_e_mestre" })).toBe("Só o mestre da mesa decide.");
    expect(mensagemDoErroDaForja(new Error("mesa_arquivada"))).toMatch(/arquivada/);
  });
  it("erro desconhecido vira mensagem genérica", () => {
    expect(mensagemDoErroDaForja({ message: "timeout" })).toMatch(/Tente de novo/);
  });
});

describe("descreverEfeito", () => {
  it.each([
    [{ type: "defense", value: 2 }, "+2 Defesa"],
    [{ type: "skillBonus", skill: "Luta", value: 1 }, "+1 em Luta"],
    [{ type: "resistance", damageType: "fogo", value: 5 }, "resistência a fogo 5"],
    [{ type: "resistance", damageType: "geral", value: 2 }, "RD 2"],
    [{ type: "movement", mode: "fly", value: 9, kind: "bonus" }, "+9m de deslocamento (voo)"],
    [{ type: "attackBonus", source: { flat: 1 }, weaponGroup: "ranged" }, "+1 no ataque (à distância)"],
    [{ type: "conditional", when: { equipped: "escudo" }, grants: [{ type: "defense", value: 1 }] }, "+1 Defesa (só empunhando escudo)"],
    [{ type: "pv", value: { porNivel: 1 } }, "efeito avançado (pv)"],
  ])("%j → %s", (g, texto) => {
    expect(descreverEfeito(g)).toBe(texto);
  });
});
