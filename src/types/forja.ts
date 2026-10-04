// ============================================================
// FORJA — o que a ficha guarda de um conteúdo homebrew
// ============================================================
// A ficha não aponta para a Forja: ela COPIA a definição no momento em que o
// jogador adiciona o poder ou o item (spec: docs/superpowers/specs/
// 2026-09-30-forja-fase-1-design.md). Assim a ficha abre igual se o autor
// editar ou apagar o conteúdo, e o mestre a vê sem precisar de permissão
// sobre o homebrew. A versão copiada é o que permite avisar "versão nova".

import type { Power } from "./powers";

/** De qual conteúdo da Forja veio a cópia, e em que versão. */
export interface ReferenciaDaForja {
  /** uuid em homebrew_content. */
  id: string;
  version: number;
}

/** Poder da Forja copiado para a ficha. `def.id` é `forja:<uuid>`. */
export interface PoderDaForjaNaFicha {
  version: number;
  def: Power;
}

/** Poderes da Forja da ficha, indexados pelo id do poder (`forja:<uuid>`). */
export type PoderesDaForja = Record<string, PoderDaForjaNaFicha>;
