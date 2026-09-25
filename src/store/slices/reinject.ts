// ============================================================
// REINJEÇÃO DE ITENS DERIVADOS
// ============================================================
// Itens que a ficha NÃO ganhou por compra vivem no mesmo creationInventory,
// marcados por um prefixo de instanceId ("origin-", "kit-", "choice-<id>-").
// `reinject` reconstrói um prefixo inteiro: é idempotente, e tira do paper-doll
// o que sumiu do inventário (item equipado que deixou de ser concedido).
//
// Mora num módulo próprio, e não dentro de uma fatia, porque MUTA ATRAVÉS de
// fatias: mexe no inventário, no equipado e na empunhadura. Quem o chama são a
// origem, o kit inicial e as escolhas pendentes — três domínios distintos. Uma
// função assim não pertence a nenhuma das fatias; pertence à costura entre
// elas, e é honesto que isso tenha um arquivo com esse nome.

import type { CreationItem, EquipSlot } from "../../lib/constants/items";
import type { CharacterState } from "../character-store";

export function reinject(state: CharacterState, prefix: string, items: CreationItem[]) {
  state.creationInventory = state.creationInventory.filter(
    (i) => !i.instanceId.startsWith(prefix)
  );
  for (const [slot, it] of Object.entries(state.equippedItems) as [
    EquipSlot,
    CreationItem | undefined
  ][]) {
    if (it?.instanceId.startsWith(prefix)) {
      delete state.equippedItems[slot];
      if (slot === "mainHand") state.mainHandGrip = "1H";
    }
  }
  state.creationInventory.push(...items);
}
