// ─── Regras da mesa ────────────────────────────────────────────
// Lógica pura das configurações: padrões, validação e conversão de/para a
// linha do banco. Uma mesa sem linha em mesa_settings vale exatamente o
// padrão — assim nenhuma mesa criada antes desta feature precisa de backfill,
// e a tela funciona igual nos dois casos.

import { z } from "zod";
import { LIVROS_CONHECIDOS, normalizarLivrosDaMesa } from "./catalogo";

export type MesaConfig = {
  /** Minutos sem interação até a presença marcar o jogador como "ausente". */
  ausenteAposMinutos: number;
  /** Segundos de votação no need/greed. null = sem timer. */
  needGreedTimeoutSeconds: number | null;
  /**
   * Livros que valem NESTA campanha. null = sem restrição (o padrão): vale
   * tudo o que cada jogador tiver. Ver lib/mesa/catalogo.ts.
   */
  livrosPermitidos: string[] | null;
};

export const AUSENTE_MINUTOS_MIN = 1;
export const AUSENTE_MINUTOS_MAX = 120;
export const NEED_GREED_SEGUNDOS_MIN = 5;
export const NEED_GREED_SEGUNDOS_MAX = 600;

export const CONFIG_PADRAO: MesaConfig = {
  ausenteAposMinutos: 5,
  needGreedTimeoutSeconds: 30,
  livrosPermitidos: null,
};

export const MesaConfigSchema = z.object({
  ausenteAposMinutos: z
    .number()
    .int()
    .min(AUSENTE_MINUTOS_MIN)
    .max(AUSENTE_MINUTOS_MAX),
  needGreedTimeoutSeconds: z
    .number()
    .int()
    .min(NEED_GREED_SEGUNDOS_MIN)
    .max(NEED_GREED_SEGUNDOS_MAX)
    .nullable(),
  livrosPermitidos: z.array(z.enum(LIVROS_CONHECIDOS)).nullable(),
});

/**
 * Valida a entrada da tela; null = recusada (a tela mostra a faixa aceita).
 *
 * Remonta o objeto em vez de devolver `r.data` porque o tsconfig deste projeto
 * roda com `strict: false`: sem strictNullChecks, `undefined` estende todo
 * tipo e a inferência do zod marca TODA chave do schema como opcional, então
 * `r.data` não casa com MesaConfig. A validação é do zod; a forma, daqui.
 */
export function validarConfig(entrada: unknown): MesaConfig | null {
  const r = MesaConfigSchema.safeParse(entrada);
  if (!r.success) return null;
  const { ausenteAposMinutos, needGreedTimeoutSeconds, livrosPermitidos } = r.data;
  return {
    ausenteAposMinutos: Number(ausenteAposMinutos),
    needGreedTimeoutSeconds:
      needGreedTimeoutSeconds === null || needGreedTimeoutSeconds === undefined
        ? null
        : Number(needGreedTimeoutSeconds),
    livrosPermitidos: normalizarLivrosDaMesa(livrosPermitidos),
  };
}

export type LinhaMesaSettings = {
  ausente_apos_minutos?: number | null;
  need_greed_timeout_seconds?: number | null;
  livros_permitidos?: string[] | null;
};

/**
 * Linha do banco → config. Campo ausente, nulo ou fora da faixa cai no padrão:
 * uma linha estranha não pode deixar a sala sem regra de presença.
 * Exceção: `need_greed_timeout_seconds` nulo é uma escolha de verdade
 * ("sem timer"), então só vira padrão quando a LINHA INTEIRA não existe.
 */
export function configDaLinha(linha: LinhaMesaSettings | null | undefined): MesaConfig {
  if (!linha) return { ...CONFIG_PADRAO };
  return {
    ausenteAposMinutos: dentroDaFaixa(
      linha.ausente_apos_minutos,
      AUSENTE_MINUTOS_MIN,
      AUSENTE_MINUTOS_MAX,
      CONFIG_PADRAO.ausenteAposMinutos
    ),
    needGreedTimeoutSeconds:
      linha.need_greed_timeout_seconds === null || linha.need_greed_timeout_seconds === undefined
        ? null
        : dentroDaFaixa(
            linha.need_greed_timeout_seconds,
            NEED_GREED_SEGUNDOS_MIN,
            NEED_GREED_SEGUNDOS_MAX,
            CONFIG_PADRAO.needGreedTimeoutSeconds ?? 30
          ),
    livrosPermitidos: normalizarLivrosDaMesa(linha.livros_permitidos),
  };
}

export function linhaDaConfig(mesaId: string, config: MesaConfig) {
  return {
    mesa_id: mesaId,
    ausente_apos_minutos: config.ausenteAposMinutos,
    need_greed_timeout_seconds: config.needGreedTimeoutSeconds,
    livros_permitidos: config.livrosPermitidos,
  };
}

/** O que o hook de presença consome. */
export function ausenteAposMs(config: MesaConfig): number {
  return config.ausenteAposMinutos * 60_000;
}

function dentroDaFaixa(
  valor: number | null | undefined,
  min: number,
  max: number,
  padrao: number
): number {
  if (typeof valor !== "number" || !Number.isFinite(valor)) return padrao;
  if (valor < min || valor > max) return padrao;
  return Math.round(valor);
}
