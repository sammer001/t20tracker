// ============================================================
// FATIA: ORIGEM
// ============================================================
// O histórico do personagem antes de ser aventureiro: concede perícias,
// poderes e itens iniciais.
//
// Trocar de origem zera TUDO que veio da anterior — as escolhas de benefício,
// os itens dessas escolhas e os itens fixos. Isso passa por `reinject`, que
// muta o inventário: a origem é um dos três domínios que legitimamente
// escrevem na fatia de itens (ver slices/reinject.ts).

import { ORIGIN_BY_ID } from "../../lib/constants/origins";
import { toCreationItem } from "../../lib/constants/items";
import { grantKey, optionId } from "./chaveDeGrant";
import { reinject } from "./reinject";
import type { CriadorDeFatia } from "./tipos";

export interface FatiaDeOrigem {
  origin: string | null;
  setOrigin: (id: string | null) => void;
  toggleOriginBenefit: (benefitId: string) => void;
  clearOrigin: () => void;
}

export const criarFatiaDeOrigem: CriadorDeFatia<FatiaDeOrigem> = (set) => ({
  origin: null,

  setOrigin: (id) =>
    set((state) => {
      // Troca de origem zera TUDO que veio da anterior: escolhas (benefícios,
      // arma, item-inicial…), os itens dessas escolhas e os itens fixos.
      if (state.origin) {
        for (const key of Object.keys(state.resolvedChoices)) {
          if (key.startsWith(`${state.origin}:`)) {
            delete state.resolvedChoices[key];
            reinject(state, `choice-${key}-`, []);
          }
        }
      }
      state.origin = id;

      // grantedItems da origem → mochila. toCreationItem nunca descarta: o
      // que não está no catálogo entra como item avulso (ver items.ts).
      reinject(
        state,
        "origin-",
        id
          ? (ORIGIN_BY_ID[id]?.grantedItems ?? []).map((itemName, idx) =>
              toCreationItem(itemName, `origin-${id}-${itemName}-${idx}`)
            )
          : []
      );
    }),

  toggleOriginBenefit: (benefitId) =>
    set((state) => {
      if (!state.origin) return;
      const originDef = ORIGIN_BY_ID[state.origin];
      const choiceId = `${state.origin}:beneficios`;
      // Fonte única: o grant vem das options do choice :beneficios (não mais
      // de benefitOptions). benefitId === grantKey da opção (perícia→nome, poder→id).
      const choice = originDef?.grants?.find(
        (g) => g.type === "choice" && g.choiceId === choiceId
      );
      if (!choice || choice.type !== "choice") return;

      // benefitId === OptionVM.id (cru) — casa por optionId, não pelo grantKey prefixado.
      const grant = choice.options.find((o) => optionId(o) === benefitId);
      if (!grant) return;

      const current = state.resolvedChoices[choiceId] ?? [];
      const key = grantKey(grant);
      const isSelected = current.some((g) => grantKey(g) === key);

      if (isSelected) {
        state.resolvedChoices[choiceId] = current.filter((g) => grantKey(g) !== key);
      } else {
        if (current.length >= choice.pick) return;
        state.resolvedChoices[choiceId] = [...current, grant];
      }
    }),

  clearOrigin: () =>
    set((state) => {
      if (state.origin) {
        delete state.resolvedChoices[`${state.origin}:beneficios`];
      }
      state.origin = null;
    }),
});
