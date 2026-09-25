// ============================================================
// ATRIBUTOS BASE — validação compartilhada pelas rotas de personagem
// ============================================================
// baseStr…baseCha eram validados campo a campo, à mão, no POST
// (api/characters) e no PATCH (api/characters/[id]): doze linhas com o mesmo
// `z.number().int().min(1).max(30)` e só o sufixo mudando. Um limite novo
// (ou um atributo novo) precisava ser lembrado nos dois lugares.
//
// A faixa é a da COLUNA no banco, guardada no formato da store (score D&D:
// 10 + 2×mod — ver attributeEntry.toStoreValue), não a regra de criação.

import { z } from "zod";
import type { AttributeKey, Character } from "../../types/index";

export const VALOR_BASE_MIN = 1;
export const VALOR_BASE_MAX = 30;

export const ValorDeAtributoBase = z.number().int().min(VALOR_BASE_MIN).max(VALOR_BASE_MAX);

/** Atributo → coluna. Tipado: `character[CAMPO_BASE[a]]` é `number`, sem cast. */
export const CAMPO_BASE = {
  str: "baseStr",
  dex: "baseDex",
  con: "baseCon",
  int: "baseInt",
  wis: "baseWis",
  cha: "baseCha",
} as const satisfies Record<AttributeKey, keyof Character>;

/**
 * Os seis campos baseXxx com o mesmo validador — `valor` decide o que muda
 * entre rotas: `.default(10)` na criação, `.optional()` no PATCH.
 */
export function camposDeAtributosBase<T extends z.ZodTypeAny>(valor: T) {
  return {
    baseStr: valor,
    baseDex: valor,
    baseCon: valor,
    baseInt: valor,
    baseWis: valor,
    baseCha: valor,
  };
}
