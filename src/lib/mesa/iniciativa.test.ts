import { describe, it, expect } from "vitest";
import {
  EntradaSchema,
  detalheDaRolagem,
  validarEntrada,
  iniciativaEmJogo,
  ordenarEntradas,
  ordenarJogadoresPorIniciativa,
  proximoTurno,
  resumoDaIniciativa,
  turnoAnterior,
  type EntradaDeIniciativa,
  type EstadoDaIniciativa,
} from "./iniciativa";

const T0 = Date.parse("2026-08-27T21:00:00.000Z");

const entrada = (
  id: string,
  nome: string,
  valor: number,
  extra: Partial<EntradaDeIniciativa> = {},
  minuto = 0
): EntradaDeIniciativa => ({
  id,
  mesa_id: "m1",
  nome,
  valor,
  dado: null,
  bonus: null,
  character_id: null,
  user_id: null,
  created_at: new Date(T0 + minuto * 60_000).toISOString(),
  pv_atual: null,
  pv_max: null,
  pm_atual: null,
  pm_max: null,
  defesa: null,
  ataque: null,
  ...extra,
});

const LISTA = [
  entrada("e1", "Arus", 18, { character_id: "c1", user_id: "u1" }, 0),
  entrada("e2", "Ogro", 12, {}, 1),
  entrada("e3", "Nimb", 18, { character_id: "c2", user_id: "u2" }, 2),
];

const estado = (over: Partial<EstadoDaIniciativa> = {}): EstadoDaIniciativa => ({
  mesa_id: "m1",
  rodada: 1,
  turno_de: null,
  atualizada_em: new Date(T0).toISOString(),
  ...over,
});

describe("ordenarEntradas", () => {
  it("maior iniciativa primeiro", () => {
    expect(ordenarEntradas(LISTA).map((e) => e.nome)).toEqual(["Arus", "Nimb", "Ogro"]);
  });

  it("empate desempata por quem entrou antes — e não dança entre renders", () => {
    const uma = ordenarEntradas(LISTA).map((e) => e.id);
    const outra = ordenarEntradas([...LISTA].reverse()).map((e) => e.id);
    expect(uma).toEqual(outra);
    expect(uma).toEqual(["e1", "e3", "e2"]);
  });

  it("não muta a lista recebida", () => {
    const copia = [...LISTA];
    ordenarEntradas(copia);
    expect(copia.map((e) => e.id)).toEqual(["e1", "e2", "e3"]);
  });
});

describe("proximoTurno", () => {
  it("sem ninguém jogando, começa pelo topo", () => {
    expect(proximoTurno(LISTA, estado())).toEqual({ turnoDe: "e1", rodada: 1, virouRodada: false });
  });

  it("anda na ordem", () => {
    expect(proximoTurno(LISTA, estado({ turno_de: "e1" })).turnoDe).toBe("e3");
    expect(proximoTurno(LISTA, estado({ turno_de: "e3" })).turnoDe).toBe("e2");
  });

  it("passando do último, volta ao topo e sobe a rodada", () => {
    expect(proximoTurno(LISTA, estado({ turno_de: "e2", rodada: 2 }))).toEqual({
      turnoDe: "e1",
      rodada: 3,
      virouRodada: true,
    });
  });

  it("entrada que saiu da lista no meio do combate não trava o turno", () => {
    expect(proximoTurno(LISTA, estado({ turno_de: "sumiu" })).turnoDe).toBe("e1");
  });

  it("lista vazia não inventa turno", () => {
    expect(proximoTurno([], estado({ rodada: 4 }))).toEqual({
      turnoDe: null,
      rodada: 4,
      virouRodada: false,
    });
  });
});

describe("turnoAnterior", () => {
  it("volta um na ordem", () => {
    expect(turnoAnterior(LISTA, estado({ turno_de: "e2" })).turnoDe).toBe("e3");
  });

  it("no primeiro da rodada, volta pro último e desce a rodada", () => {
    expect(turnoAnterior(LISTA, estado({ turno_de: "e1", rodada: 3 }))).toEqual({
      turnoDe: "e2",
      rodada: 2,
      virouRodada: true,
    });
  });

  it("não desce abaixo da rodada 1", () => {
    expect(turnoAnterior(LISTA, estado({ turno_de: "e1", rodada: 1 })).rodada).toBe(1);
  });
});

describe("ordenarJogadoresPorIniciativa", () => {
  const jogadores = [
    { userId: "u1", characterId: "c1", nome: "Arus" },
    { userId: "u2", characterId: "c2", nome: "Nimb" },
    { userId: "u3", characterId: "c3", nome: "Sszzaas" },
  ];

  it("sem combate, mantém a ordem de entrada na campanha", () => {
    expect(ordenarJogadoresPorIniciativa(jogadores, []).map((j) => j.nome)).toEqual([
      "Arus",
      "Nimb",
      "Sszzaas",
    ]);
  });

  it("com combate, a iniciativa manda — quem está fora dele vai pro fim", () => {
    const entradas = [
      entrada("e1", "Nimb", 21, { character_id: "c2" }),
      entrada("e2", "Arus", 9, { character_id: "c1" }),
    ];
    expect(ordenarJogadoresPorIniciativa(jogadores, entradas).map((j) => j.nome)).toEqual([
      "Nimb",
      "Arus",
      "Sszzaas",
    ]);
  });

  it("casa a entrada pelo user_id quando não há character_id", () => {
    const entradas = [entrada("e1", "Sszzaas", 25, { user_id: "u3" })];
    expect(ordenarJogadoresPorIniciativa(jogadores, entradas)[0].nome).toBe("Sszzaas");
  });

  it("empate na iniciativa cai pra ordem de entrada", () => {
    const entradas = [
      entrada("e1", "Nimb", 15, { character_id: "c2" }),
      entrada("e2", "Arus", 15, { character_id: "c1" }),
    ];
    expect(ordenarJogadoresPorIniciativa(jogadores, entradas).map((j) => j.nome)).toEqual([
      "Arus",
      "Nimb",
      "Sszzaas",
    ]);
  });

  it("não muta a lista recebida", () => {
    const copia = [...jogadores];
    ordenarJogadoresPorIniciativa(copia, [entrada("e1", "Nimb", 30, { character_id: "c2" })]);
    expect(copia.map((j) => j.nome)).toEqual(["Arus", "Nimb", "Sszzaas"]);
  });
});

describe("resumoDaIniciativa e iniciativaEmJogo", () => {
  it("conta a rodada e de quem é a vez", () => {
    expect(resumoDaIniciativa(LISTA, estado({ rodada: 3, turno_de: "e3" }))).toBe(
      "Rodada 3 · vez de Nimb"
    );
    expect(resumoDaIniciativa(LISTA, estado())).toBe("Rodada 1 · ninguém começou");
    expect(resumoDaIniciativa([], null)).toBe("Nenhum combate em andamento");
  });

  it("sabe se tem combate rolando", () => {
    expect(iniciativaEmJogo(LISTA)).toBe(true);
    expect(iniciativaEmJogo([])).toBe(false);
  });
});

describe("EntradaSchema", () => {
  it("aceita o que o banco aceita", () => {
    expect(EntradaSchema.safeParse({ nome: "Ogro", valor: 12 }).success).toBe(true);
    expect(EntradaSchema.safeParse({ nome: "Ogro", valor: -3 }).success).toBe(true);
  });

  it("validarEntrada devolve a entrada tipada, ou null", () => {
    expect(validarEntrada({ nome: "  Ogro  ", valor: 12 })).toEqual({ nome: "Ogro", valor: 12 });
    expect(validarEntrada({ nome: "", valor: 12 })).toBeNull();
    expect(validarEntrada({ nome: "Ogro", valor: Number.NaN })).toBeNull();
    expect(validarEntrada(null)).toBeNull();
  });

  it("recusa nome vazio e valor absurdo", () => {
    expect(EntradaSchema.safeParse({ nome: "  ", valor: 10 }).success).toBe(false);
    expect(EntradaSchema.safeParse({ nome: "Ogro", valor: 101 }).success).toBe(false);
    expect(EntradaSchema.safeParse({ nome: "Ogro", valor: 1.5 }).success).toBe(false);
  });
});

describe("detalheDaRolagem", () => {
  it("mostra a conta quando o jogador rolou", () => {
    expect(detalheDaRolagem(entrada("e1", "Arus", 17, { dado: 12, bonus: 5 }))).toBe("d20 12 +5");
  });

  it("bônus negativo aparece com o sinal certo", () => {
    expect(detalheDaRolagem(entrada("e1", "Ogro", 9, { dado: 11, bonus: -2 }))).toBe("d20 11 -2");
  });

  it("bônus zero ainda é uma conta que a mesa confere", () => {
    expect(detalheDaRolagem(entrada("e1", "Arus", 12, { dado: 12, bonus: 0 }))).toBe("d20 12 +0");
  });

  it("linha posta na mão pelo mestre não tem conta pra mostrar", () => {
    expect(detalheDaRolagem(entrada("e1", "Ogro", 14))).toBeNull();
    expect(detalheDaRolagem(entrada("e1", "Ogro", 14, { dado: 14 }))).toBeNull();
  });
});
