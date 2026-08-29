// ============================================================
// REGISTRY DE HANDLERS
// ============================================================
//
// O despacho do resolvedor. `HandlerRegistry` é um tipo mapeado sobre
// `Grant["type"]`, então esta tabela precisa ter uma entrada por variante —
// adicionar um Grant sem handler é erro de compilação aqui.

import type { HandlerRegistry } from "./types";
import * as atributos from "./attributes";
import * as pericias from "./skills";
import * as combate from "./combat";
import * as magia from "./magic";
import * as estrutura from "./structure";

export const HANDLERS: HandlerRegistry = {
  ...atributos,
  ...pericias,
  ...combate,
  ...magia,
  ...estrutura,
};

export type { Handler, HandlerEnv, HandlerRegistry, ApplyCtx } from "./types";
