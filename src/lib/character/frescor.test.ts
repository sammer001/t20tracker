import { describe, it, expect } from "vitest";
import { precisaDadosAtuais, IDADE_MAXIMA_FRESCA } from "./frescor";

describe("precisaDadosAtuais", () => {
  const t = 1_000_000;
  it("navegação normal (dado de agora há pouco) não busca de novo", () => {
    expect(precisaDadosAtuais(t, t + 400)).toBe(false);
    expect(precisaDadosAtuais(t, t + IDADE_MAXIMA_FRESCA)).toBe(false);
  });
  it("dado pré-carregado (o jogador ficou na lista) busca de novo", () => {
    expect(precisaDadosAtuais(t, t + 4_000)).toBe(true);
    expect(precisaDadosAtuais(t, t + 4 * 60_000)).toBe(true);
  });
  it("relógio do aparelho um pouco atrasado ainda conta como fresco", () => {
    expect(precisaDadosAtuais(t, t - 1_500)).toBe(false);
  });
  it("relógio muito fora: na dúvida, busca de novo", () => {
    expect(precisaDadosAtuais(t, t - 60_000)).toBe(true);
  });
});
