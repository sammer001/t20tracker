// src/lib/engine/claimedChoices.ts
import type { PendingChoice } from "../../types/grants";

export const CLAIMED_CHOICE_SUFFIXES = [":beneficios"] as const;

export function isClaimedChoice(choiceId: string): boolean {
  return CLAIMED_CHOICE_SUFFIXES.some((suf) => choiceId.endsWith(suf));
}

export function shouldPickerHandle(choice: PendingChoice): boolean {
  if (isClaimedChoice(choice.choiceId)) return false;
  // query = pool dinâmica (poder/perícia/item por filtro) → sempre do picker.
  if (choice.query != null) return true;
  // Sem query, as options estáticas costumam ter tela inline dedicada (classe,
  // raça) — mas essas telas resolvem perícia e poder, nunca item. Então a
  // presença de UMA option de item já identifica uma escolha órfã (as de origem:
  // ":item-inicial", as derivadas de grants `itemChoice`, e as mistas como
  // `capanga:marca`, que oferece um item OU um poder). Sem isto o jogador nunca
  // escolhe a arma/ferramenta/marca que a origem promete.
  return choice.options.some((o) => o.type === "item");
}
