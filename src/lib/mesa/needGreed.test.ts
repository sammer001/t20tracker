import { describe, it, expect } from "vitest";
import {
  descreverDesfecho,
  faltamVotar,
  mensagemDeErroDaDisputa,
  podeEncerrar,
  resolverDisputa,
  rolagemValida,
  segundosRestantes,
  type Disputa,
  type VotoDaDisputa,
} from "./needGreed";

const T0 = Date.parse("2026-08-27T20:00:00.000Z");

const disputa = (over: Partial<Disputa> = {}): Disputa => ({
  id: "d1",
  item_id: "i1",
  container_id: "b1",
  status: "aberta",
  prazo: new Date(T0 + 30_000).toISOString(),
  vencedor_user_id: null,
  vencedor_character_id: null,
  desfecho: null,
  created_at: new Date(T0).toISOString(),
  encerrada_em: null,
  ...over,
});

const voto = (
  user_id: string,
  escolha: VotoDaDisputa["escolha"],
  rolagem: number | null,
  desempate: number | null = null
): VotoDaDisputa => ({
  id: `v-${user_id}`,
  dispute_id: "d1",
  user_id,
  character_id: `c-${user_id}`,
  escolha,
  rolagem,
  desempate,
  created_at: new Date(T0).toISOString(),
});

describe("resolverDisputa", () => {
  it("need vence greed mesmo com rolagem menor", () => {
    const r = resolverDisputa([voto("a", "need", 12), voto("b", "greed", 98)]);
    expect(r.grupo).toBe("need");
    expect(r.vencedor?.user_id).toBe("a");
  });

  it("sem need, decide entre os greeds", () => {
    const r = resolverDisputa([voto("a", "pass", null), voto("b", "greed", 40), voto("c", "greed", 77)]);
    expect(r.grupo).toBe("greed");
    expect(r.vencedor?.user_id).toBe("c");
  });

  it("só passes: ninguém leva, o item fica no baú", () => {
    const r = resolverDisputa([voto("a", "pass", null), voto("b", "pass", null)]);
    expect(r).toEqual({ grupo: "ninguem", vencedor: null, empatados: [] });
  });

  it("sem voto nenhum também é 'ninguém'", () => {
    expect(resolverDisputa([]).grupo).toBe("ninguem");
  });

  it("empate no topo não escolhe vencedor — aponta os empatados", () => {
    const r = resolverDisputa([voto("a", "need", 88), voto("b", "need", 88), voto("c", "need", 12)]);
    expect(r.vencedor).toBeNull();
    expect(r.empatados.map((v) => v.user_id)).toEqual(["a", "b"]);
  });

  it("depois do desempate, quem vale é a nova rolagem", () => {
    const r = resolverDisputa([voto("a", "need", 88, 30), voto("b", "need", 88, 71), voto("c", "need", 12)]);
    expect(r.vencedor?.user_id).toBe("b");
    expect(rolagemValida(r.vencedor!)).toBe(71);
  });

  it("o desempate é entre os empatados — quem não empatou não se aproveita da re-rolagem baixa", () => {
    // A e B empataram em 88 e rolaram de novo (30 e 71); C tirou 80 e JÁ tinha
    // perdido. Comparar 80 contra as rolagens novas daria a vitória a C.
    const r = resolverDisputa([
      voto("a", "need", 88, 30),
      voto("b", "need", 88, 71),
      voto("c", "need", 80),
    ]);
    expect(r.vencedor?.user_id).toBe("b");
  });

  it("empate só conta dentro do grupo vencedor — greed empatado não atrapalha o need", () => {
    const r = resolverDisputa([voto("a", "need", 50), voto("b", "greed", 99), voto("c", "greed", 99)]);
    expect(r.grupo).toBe("need");
    expect(r.vencedor?.user_id).toBe("a");
    expect(r.empatados).toEqual([]);
  });

  it("voto sem rolagem não entra na disputa (pass é pass)", () => {
    const r = resolverDisputa([voto("a", "need", null), voto("b", "greed", 20)]);
    expect(r.grupo).toBe("greed");
    expect(r.vencedor?.user_id).toBe("b");
  });
});

describe("faltamVotar", () => {
  it("lista quem ainda não votou", () => {
    const elegiveis = [{ userId: "a" }, { userId: "b" }, { userId: "c" }];
    expect(faltamVotar(elegiveis, [voto("a", "need", 10)]).map((e) => e.userId)).toEqual(["b", "c"]);
    expect(faltamVotar(elegiveis, [voto("a", "need", 10), voto("b", "pass", null), voto("c", "greed", 5)])).toEqual([]);
  });
});

describe("segundosRestantes", () => {
  it("conta o que falta do prazo", () => {
    expect(segundosRestantes(disputa(), T0)).toBe(30);
    expect(segundosRestantes(disputa(), T0 + 25_000)).toBe(5);
  });

  it("nunca fica negativo", () => {
    expect(segundosRestantes(disputa(), T0 + 90_000)).toBe(0);
  });

  it("mesa sem timer não tem contagem", () => {
    expect(segundosRestantes(disputa({ prazo: null }), T0)).toBeNull();
    expect(segundosRestantes(disputa({ prazo: "não é data" }), T0)).toBeNull();
  });
});

describe("podeEncerrar", () => {
  it("o mestre encerra quando quiser — é a única saída da mesa sem timer", () => {
    expect(podeEncerrar(disputa({ prazo: null }), 3, 0, true, T0)).toBe(true);
    expect(podeEncerrar(disputa({ prazo: null }), 3, 0, false, T0)).toBe(false);
  });

  it("todo mundo votou: encerra sem esperar o relógio", () => {
    expect(podeEncerrar(disputa(), 2, 2, false, T0)).toBe(true);
  });

  it("prazo vencido encerra mesmo com gente sem votar", () => {
    expect(podeEncerrar(disputa(), 3, 1, false, T0 + 31_000)).toBe(true);
    expect(podeEncerrar(disputa(), 3, 1, false, T0 + 10_000)).toBe(false);
  });

  it("disputa já encerrada não encerra de novo", () => {
    expect(podeEncerrar(disputa({ status: "encerrada" }), 3, 3, true, T0)).toBe(false);
  });
});

describe("descreverDesfecho", () => {
  it("conta quem levou e por quê", () => {
    const d = disputa({ status: "encerrada", desfecho: "need", vencedor_user_id: "a" });
    expect(descreverDesfecho(d, "Arus")).toBe("Arus levou o item, precisando e com a maior rolagem.");
    expect(descreverDesfecho({ ...d, desfecho: "greed" }, "Nimb")).toBe(
      "Nimb levou o item, cobiçando e com a maior rolagem."
    );
  });

  it("ninguém quis: o item volta pro baú", () => {
    expect(descreverDesfecho(disputa({ status: "encerrada", desfecho: "ninguem" }), null)).toBe(
      "Ninguém quis o item — ele continua no baú."
    );
  });

  it("enquanto está aberta, não anuncia resultado", () => {
    expect(descreverDesfecho(disputa(), null)).toBe("Votação em andamento.");
  });
});

describe("mensagemDeErroDaDisputa", () => {
  it("traduz os erros dos RPCs", () => {
    expect(mensagemDeErroDaDisputa({ message: "erro: ja_votou" })).toBe("Você já votou nesta disputa.");
    expect(mensagemDeErroDaDisputa("prazo_encerrado")).toContain("vale como passe");
  });

  it("erro de fora da disputa devolve null pra quem chamou tratar", () => {
    expect(mensagemDeErroDaDisputa({ message: "kaput" })).toBeNull();
    expect(mensagemDeErroDaDisputa(null)).toBeNull();
  });
});
