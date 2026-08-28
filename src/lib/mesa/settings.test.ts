import { describe, it, expect } from "vitest";
import {
  AUSENTE_MINUTOS_MAX,
  CONFIG_PADRAO,
  MesaConfigSchema,
  ausenteAposMs,
  validarConfig,
  configDaLinha,
  linhaDaConfig,
} from "./settings";

describe("configDaLinha", () => {
  it("mesa sem linha de configuração vale o padrão", () => {
    expect(configDaLinha(null)).toEqual(CONFIG_PADRAO);
    expect(configDaLinha(undefined)).toEqual(CONFIG_PADRAO);
  });

  it("lê os valores do mestre", () => {
    expect(configDaLinha({ ausente_apos_minutos: 15, need_greed_timeout_seconds: 45 })).toEqual({
      ausenteAposMinutos: 15,
      needGreedTimeoutSeconds: 45,
      livrosPermitidos: null,
    });
  });

  it("lê os livros da campanha, e lista vazia é 'sem restrição'", () => {
    expect(
      configDaLinha({ livros_permitidos: ["Livro Básico", "Heróis de Arton"] }).livrosPermitidos
    ).toEqual(["Livro Básico", "Heróis de Arton"]);
    expect(configDaLinha({ livros_permitidos: [] }).livrosPermitidos).toBeNull();
    expect(configDaLinha({}).livrosPermitidos).toBeNull();
  });

  it("timer nulo numa linha existente é 'sem timer', não o padrão", () => {
    expect(
      configDaLinha({ ausente_apos_minutos: 5, need_greed_timeout_seconds: null })
    ).toEqual({ ausenteAposMinutos: 5, needGreedTimeoutSeconds: null, livrosPermitidos: null });
  });

  it("valor fora da faixa ou corrompido cai no padrão, sem deixar a sala sem regra", () => {
    expect(configDaLinha({ ausente_apos_minutos: 0 }).ausenteAposMinutos).toBe(5);
    expect(configDaLinha({ ausente_apos_minutos: 9999 }).ausenteAposMinutos).toBe(5);
    expect(configDaLinha({ ausente_apos_minutos: Number.NaN }).ausenteAposMinutos).toBe(5);
    expect(
      configDaLinha({ ausente_apos_minutos: 5, need_greed_timeout_seconds: 1 })
        .needGreedTimeoutSeconds
    ).toBe(30);
  });

  it("ida e volta pela linha do banco preserva a configuração", () => {
    const config = {
      ausenteAposMinutos: 12,
      needGreedTimeoutSeconds: null,
      livrosPermitidos: ["Livro Básico"],
    };
    const linha = linhaDaConfig("m1", config);
    expect(linha).toEqual({
      mesa_id: "m1",
      ausente_apos_minutos: 12,
      need_greed_timeout_seconds: null,
      livros_permitidos: ["Livro Básico"],
    });
    expect(configDaLinha(linha)).toEqual(config);
  });
});

describe("MesaConfigSchema", () => {
  it("aceita uma configuração válida e o 'sem timer'", () => {
    expect(
      MesaConfigSchema.safeParse({
        ausenteAposMinutos: 5,
        needGreedTimeoutSeconds: 30,
        livrosPermitidos: null,
      }).success
    ).toBe(true);
    expect(
      MesaConfigSchema.safeParse({
        ausenteAposMinutos: 1,
        needGreedTimeoutSeconds: null,
        livrosPermitidos: ["Livro Básico"],
      }).success
    ).toBe(true);
  });

  it("recusa livro que não existe no catálogo", () => {
    expect(
      MesaConfigSchema.safeParse({
        ausenteAposMinutos: 5,
        needGreedTimeoutSeconds: 30,
        livrosPermitidos: ["Livro Inventado"],
      }).success
    ).toBe(false);
  });

  it("recusa o que o banco também recusaria", () => {
    const base = { needGreedTimeoutSeconds: 30, livrosPermitidos: null };
    expect(MesaConfigSchema.safeParse({ ...base, ausenteAposMinutos: 0 }).success).toBe(false);
    expect(MesaConfigSchema.safeParse({ ...base, ausenteAposMinutos: 5.5 }).success).toBe(false);
    expect(
      MesaConfigSchema.safeParse({ ...base, ausenteAposMinutos: AUSENTE_MINUTOS_MAX + 1 }).success
    ).toBe(false);
    expect(
      MesaConfigSchema.safeParse({ ausenteAposMinutos: 5, needGreedTimeoutSeconds: 2, livrosPermitidos: null })
        .success
    ).toBe(false);
  });
});

describe("ausenteAposMs", () => {
  it("entrega ao hook de presença o que o mestre escolheu, em ms", () => {
    const base = { needGreedTimeoutSeconds: null, livrosPermitidos: null };
    expect(ausenteAposMs({ ...base, ausenteAposMinutos: 5 })).toBe(300_000);
    expect(ausenteAposMs({ ...base, ausenteAposMinutos: 1 })).toBe(60_000);
  });
});

describe("validarConfig", () => {
  it("devolve a configuração tipada quando vale", () => {
    expect(
      validarConfig({
        ausenteAposMinutos: 10,
        needGreedTimeoutSeconds: null,
        livrosPermitidos: ["Livro Básico"],
      })
    ).toEqual({
      ausenteAposMinutos: 10,
      needGreedTimeoutSeconds: null,
      livrosPermitidos: ["Livro Básico"],
    });
  });

  it("devolve null pro que a tela precisa recusar", () => {
    expect(validarConfig({ ausenteAposMinutos: 0, needGreedTimeoutSeconds: 30, livrosPermitidos: null })).toBeNull();
    expect(
      validarConfig({ ausenteAposMinutos: Number.NaN, needGreedTimeoutSeconds: 30, livrosPermitidos: null })
    ).toBeNull();
    expect(validarConfig({})).toBeNull();
    expect(validarConfig(null)).toBeNull();
  });
});
