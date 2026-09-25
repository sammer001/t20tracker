import { describe, it, expect } from "vitest";
import { z } from "zod";
import { camposDeAtributosBase, ValorDeAtributoBase, VALOR_BASE_MAX, VALOR_BASE_MIN } from "./atributosSchema";
import { MANUAL_MAX, MANUAL_MIN, toStoreValue } from "./attributeEntry";

describe("camposDeAtributosBase", () => {
  const criacao = z.object(camposDeAtributosBase(ValorDeAtributoBase.default(10)));
  const patch = z.object(camposDeAtributosBase(ValorDeAtributoBase.optional()));

  it("criação: ausente vira 10", () => {
    expect(criacao.parse({})).toEqual({ baseStr: 10, baseDex: 10, baseCon: 10, baseInt: 10, baseWis: 10, baseCha: 10 });
  });

  it("patch: ausente continua ausente", () => {
    expect(patch.parse({ baseCon: 14 })).toEqual({ baseCon: 14 });
  });

  it.each([0, 31, 10.5])("rejeita %s nas duas rotas", (v) => {
    expect(criacao.safeParse({ baseWis: v }).success).toBe(false);
    expect(patch.safeParse({ baseWis: v }).success).toBe(false);
  });

  it("a entrada manual da ficha cabe na coluna", () => {
    // attributeEntry limita o que a pessoa digita; se esses limites passarem
    // da faixa do banco, o PATCH devolve 400 e a edição se perde.
    expect(toStoreValue(MANUAL_MIN)).toBeGreaterThanOrEqual(VALOR_BASE_MIN);
    expect(toStoreValue(MANUAL_MAX)).toBeLessThanOrEqual(VALOR_BASE_MAX);
  });
});
