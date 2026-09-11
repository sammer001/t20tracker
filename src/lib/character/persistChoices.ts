// ============================================================
// PERSISTÊNCIA DAS EDIÇÕES NUMA FICHA JÁ SALVA
// ============================================================
//
// Escolha resolvida DEPOIS da criação (o poder que se ganha a cada nível, a
// arma que a origem promete) só existia na store: ao recarregar a página,
// `hydrateFromDb` sobrescrevia `resolvedChoices` com a cópia do banco e o
// poder escolhido — com todos os seus grants — sumia da ficha. Estes helpers
// gravam a cópia nova no banco pelo mesmo PATCH que a edição de perícias usa.
//
// O retorno é um RESULTADO, não um booleano. `false` dizia só "não gravou" e
// jogava rede caída, sessão expirada e payload inválido no mesmo balde — a UI
// não tinha como escolher entre "tente de novo" e "entre de novo", e o
// chamador que ignorasse o valor fechava o drawer como se tivesse dado certo.

import type { Grant } from "../../types/grants";
import type { CreationStateBlob } from "./creationState";

export type MotivoDeFalha =
  /** Não saiu do navegador: offline, DNS, timeout. Repetir costuma resolver. */
  | "rede"
  /** 401 — sessão expirada. Repetir NÃO resolve; a pessoa precisa entrar de novo. */
  | "autenticacao"
  /** 400 — o corpo não passou no zod da rota. É bug nosso, não do usuário. */
  | "validacao"
  /** 404, 5xx, e o resto. */
  | "servidor";

export type ResultadoDePersistencia =
  | { ok: true }
  | { ok: false; motivo: MotivoDeFalha; status?: number };

/** Mensagem para o usuário, por motivo. Uma fonte só — as telas não inventam a sua. */
export const MENSAGEM_DE_FALHA: Record<MotivoDeFalha, string> = {
  rede: "Sem conexão com o servidor. Verifique a internet e tente de novo.",
  autenticacao: "Sua sessão expirou. Entre de novo para salvar.",
  validacao: "O servidor recusou os dados. Recarregue a página e tente de novo.",
  servidor: "O servidor falhou ao salvar. Tente de novo em instantes.",
};

/**
 * O PATCH que todas as edições pós-criação compartilham. Antes isto era três
 * funções idênticas — mesmo try, mesmo fetch, mesmo `catch { return false }` —
 * variando só o corpo do JSON.
 */
async function patchCharacter(
  characterId: string,
  body: object
): Promise<ResultadoDePersistencia> {
  let res: Response;
  try {
    res = await fetch(`/api/characters/${characterId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, motivo: "rede" };
  }
  if (res.ok) return { ok: true };
  if (res.status === 401) return { ok: false, motivo: "autenticacao", status: 401 };
  if (res.status === 400) return { ok: false, motivo: "validacao", status: 400 };
  return { ok: false, motivo: "servidor", status: res.status };
}

/** Sub-escolhas resolvidas (poder de nível, item de origem). */
export const persistResolvedChoices = (
  characterId: string,
  resolvedChoices: Record<string, Grant[]>
): Promise<ResultadoDePersistencia> => patchCharacter(characterId, { resolvedChoices });

// O blob inteiro reconstruído da store viva (a rota SUBSTITUI, não mescla —
// ver api/characters/[id]/route.ts). Usado por edições feitas DEPOIS da
// criação que moram nesse JSON: perícias treinadas, reskin de item. Só faz
// sentido com `isPersisted` — durante a criação quem grava é o
// SaveCharacterButton, no fim do wizard.
export const persistCreationState = (
  characterId: string,
  creationState: CreationStateBlob
): Promise<ResultadoDePersistencia> => patchCharacter(characterId, { creationState });

// Atributos base da ficha JÁ SALVA (edição depois do fato — ver
// EditAttributesPanel). Vão junto os espelhos de PV/PM máximos calculados
// pelo motor: mudar Constituição muda o teto de PV, e é a coluna maxHp que a
// sala e a listagem leem sem rodar o motor de cada personagem.
export interface BaseAttributesPatch {
  baseStr: number; baseDex: number; baseCon: number;
  baseInt: number; baseWis: number; baseCha: number;
  currentHp?: number;
  maxHp?: number;
  maxPm?: number;
}

export const persistBaseAttributes = (
  characterId: string,
  attrs: BaseAttributesPatch
): Promise<ResultadoDePersistencia> => patchCharacter(characterId, attrs);
