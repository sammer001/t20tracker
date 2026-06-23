// src/lib/engine/claimedChoices.ts
import type { PendingChoice } from "../../types/grants";

export const CLAIMED_CHOICE_SUFFIXES = [":beneficios"] as const;

export function isClaimedChoice(choiceId: string): boolean {
  return CLAIMED_CHOICE_SUFFIXES.some((suf) => choiceId.endsWith(suf));
}

export function shouldPickerHandle(choice: PendingChoice): boolean {
  return choice.query != null && !isClaimedChoice(choice.choiceId);
}
