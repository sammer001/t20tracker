import { describe, it, expect } from "vitest";
import type { RosterRow } from "./api";
import { candidatosAMestre, nomeNaMesa, papelNaMesa, precisaEscolherPersonagem } from "./papel";

const linha = (over: Partial<RosterRow> & { user_id: string }): RosterRow => ({
  display_name: "Alguém",
  role: "jogador",
  character_id: null,
  character_name: null,
  class_name: null,
  level: null,
  current_hp: null,
  max_hp: null,
  current_pm: null,
  max_pm: null,
  espectador: false,
  ...over,
});

const MESA: RosterRow[] = [
  linha({ user_id: "m", display_name: "Vectorius", role: "mestre" }),
  linha({ user_id: "j1", display_name: "Ana", character_id: "c1", character_name: "Arus" }),
  linha({ user_id: "j2", display_name: "Beto", espectador: true }),
  // O mestre antigo, recém-rebaixado: sem personagem e sem ter escolhido nada.
  linha({ user_id: "ex", display_name: "Carla" }),
];

describe("papelNaMesa", () => {
  it("reconhece cada situação", () => {
    expect(papelNaMesa(MESA, "m")).toBe("mestre");
    expect(papelNaMesa(MESA, "j1")).toBe("jogando");
    expect(papelNaMesa(MESA, "j2")).toBe("assistindo");
    expect(papelNaMesa(MESA, "ex")).toBe("precisa-escolher");
  });

  it("quem não é da mesa está fora", () => {
    expect(papelNaMesa(MESA, "estranho")).toBe("fora");
    expect(papelNaMesa(MESA, null)).toBe("fora");
  });
});

describe("precisaEscolherPersonagem", () => {
  it("pergunta pro mestre antigo depois da transferência", () => {
    expect(precisaEscolherPersonagem(MESA, "ex", true)).toBe(true);
  });

  it("não pergunta pra quem já tem personagem, assiste ou conduz", () => {
    expect(precisaEscolherPersonagem(MESA, "j1", true)).toBe(false);
    expect(precisaEscolherPersonagem(MESA, "j2", true)).toBe(false);
    expect(precisaEscolherPersonagem(MESA, "m", true)).toBe(false);
  });

  it("não pergunta antes do roster chegar — senão a tela pisca pra todo mundo", () => {
    expect(precisaEscolherPersonagem([], "ex", false)).toBe(false);
    expect(precisaEscolherPersonagem([], "ex", true)).toBe(false);
    expect(precisaEscolherPersonagem(MESA, "ex", false)).toBe(false);
  });
});

describe("candidatosAMestre", () => {
  it("lista os membros que podem receber o cargo", () => {
    expect(candidatosAMestre(MESA).map((r) => r.user_id)).toEqual(["j1", "j2", "ex"]);
  });

  it("inclui quem só assiste — devolver o cargo pra ele é decisão da mesa", () => {
    expect(candidatosAMestre(MESA).some((r) => r.espectador)).toBe(true);
  });
});

describe("nomeNaMesa", () => {
  it("usa o personagem quando existe, senão a pessoa", () => {
    expect(nomeNaMesa(MESA[1])).toBe("Arus");
    expect(nomeNaMesa(MESA[2])).toBe("Beto");
  });
});
