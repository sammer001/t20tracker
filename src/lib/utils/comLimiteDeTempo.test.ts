import { describe, it, expect } from "vitest";
import { comLimiteDeTempo } from "./comLimiteDeTempo";

const daqui = <T,>(ms: number, valor: T) => new Promise<T>((r) => setTimeout(() => r(valor), ms));

describe("comLimiteDeTempo", () => {
  it("entrega o valor quando a promessa chega a tempo", async () => {
    await expect(comLimiteDeTempo(daqui(5, "ok"), 200)).resolves.toBe("ok");
  });

  it("desiste quando estoura o limite", async () => {
    await expect(comLimiteDeTempo(daqui(200, "tarde"), 20)).rejects.toThrow("tempo_esgotado");
  });

  it("preserva o erro original quando a promessa falha antes do limite", async () => {
    const falha = Promise.reject(new Error("not_a_member"));
    await expect(comLimiteDeTempo(falha, 200)).rejects.toThrow("not_a_member");
  });

  it("uma promessa que resolve depois do limite não muda mais nada", async () => {
    const p = comLimiteDeTempo(daqui(40, "tarde"), 10);
    await expect(p).rejects.toThrow("tempo_esgotado");
    await daqui(50, null);
    await expect(p).rejects.toThrow("tempo_esgotado");
  });
});
