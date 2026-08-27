import { describe, it, expect } from "vitest";
import {
  CHAVE_MESA_ATIVA,
  ehErroDeNaoMembro,
  estaDentroDaSala,
  gravarMesaAtiva,
  lerMesaAtiva,
  type ArmazenamentoSimples,
} from "./mesaAtiva";

function fakeStorage(inicial: Record<string, string> = {}): ArmazenamentoSimples & { dados: Record<string, string> } {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k) => dados[k] ?? null,
    setItem: (k, v) => { dados[k] = v; },
    removeItem: (k) => { delete dados[k]; },
  };
}

const storageQueExplode: ArmazenamentoSimples = {
  getItem: () => { throw new Error("bloqueado"); },
  setItem: () => { throw new Error("bloqueado"); },
  removeItem: () => { throw new Error("bloqueado"); },
};

describe("lerMesaAtiva / gravarMesaAtiva", () => {
  it("guarda e recupera a mesa da aba", () => {
    const s = fakeStorage();
    gravarMesaAtiva(s, { id: "m1", nome: "A Maldição de Vectorius" });
    expect(lerMesaAtiva(s)).toEqual({ id: "m1", nome: "A Maldição de Vectorius" });
  });

  it("gravar null apaga a mesa ativa", () => {
    const s = fakeStorage();
    gravarMesaAtiva(s, { id: "m1", nome: "X" });
    gravarMesaAtiva(s, null);
    expect(lerMesaAtiva(s)).toBeNull();
    expect(s.dados[CHAVE_MESA_ATIVA]).toBeUndefined();
  });

  it("sem storage (SSR) é 'nenhuma mesa', não erro", () => {
    expect(lerMesaAtiva(null)).toBeNull();
    expect(lerMesaAtiva(undefined)).toBeNull();
    expect(() => gravarMesaAtiva(null, { id: "m1", nome: null })).not.toThrow();
  });

  it("storage bloqueado (aba anônima) não derruba a página", () => {
    expect(lerMesaAtiva(storageQueExplode)).toBeNull();
    expect(() => gravarMesaAtiva(storageQueExplode, { id: "m1", nome: null })).not.toThrow();
  });

  it("conteúdo estragado ou de formato antigo vira 'nenhuma mesa'", () => {
    expect(lerMesaAtiva(fakeStorage({ [CHAVE_MESA_ATIVA]: "{{{" }))).toBeNull();
    expect(lerMesaAtiva(fakeStorage({ [CHAVE_MESA_ATIVA]: "null" }))).toBeNull();
    expect(lerMesaAtiva(fakeStorage({ [CHAVE_MESA_ATIVA]: '"m1"' }))).toBeNull();
    expect(lerMesaAtiva(fakeStorage({ [CHAVE_MESA_ATIVA]: '{"id":""}' }))).toBeNull();
    expect(lerMesaAtiva(fakeStorage({ [CHAVE_MESA_ATIVA]: '{"nome":"sem id"}' }))).toBeNull();
  });

  it("aceita mesa sem nome — o nome chega depois, junto dos dados da mesa", () => {
    expect(lerMesaAtiva(fakeStorage({ [CHAVE_MESA_ATIVA]: '{"id":"m1"}' }))).toEqual({
      id: "m1",
      nome: null,
    });
  });
});

describe("estaDentroDaSala", () => {
  it("reconhece a sala e as rotas dentro dela", () => {
    expect(estaDentroDaSala("/mesas/m1", "m1")).toBe(true);
    expect(estaDentroDaSala("/mesas/m1/ficha/c1", "m1")).toBe(true);
  });

  it("outra mesa, a lista de mesas e o resto do site estão fora", () => {
    expect(estaDentroDaSala("/mesas/m2", "m1")).toBe(false);
    expect(estaDentroDaSala("/mesas", "m1")).toBe(false);
    expect(estaDentroDaSala("/personagens/c1", "m1")).toBe(false);
  });

  it("não confunde um id que é prefixo de outro", () => {
    expect(estaDentroDaSala("/mesas/m123", "m1")).toBe(false);
  });

  it("sem pathname ou sem mesa, está fora", () => {
    expect(estaDentroDaSala(null, "m1")).toBe(false);
    expect(estaDentroDaSala("/mesas/m1", null)).toBe(false);
  });
});

describe("ehErroDeNaoMembro", () => {
  it("reconhece o not_a_member do get_mesa_roster", () => {
    expect(ehErroDeNaoMembro({ message: 'erro: not_a_member' })).toBe(true);
    expect(ehErroDeNaoMembro("not_a_member")).toBe(true);
  });

  it("falha de rede ou de sessão não é expulsão", () => {
    expect(ehErroDeNaoMembro(new Error("Failed to fetch"))).toBe(false);
    expect(ehErroDeNaoMembro({ message: "JWT expired" })).toBe(false);
    expect(ehErroDeNaoMembro(null)).toBe(false);
    expect(ehErroDeNaoMembro(undefined)).toBe(false);
    expect(ehErroDeNaoMembro({})).toBe(false);
  });
});
