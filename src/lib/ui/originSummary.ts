// src/lib/ui/originSummary.ts
// ============================================================
// RESUMO DA ORIGEM (ficha final) — grants resolvidos → view model
// ============================================================
// Mesmo papel de pickerOptions.ts, mas para EXIBIÇÃO: a origem já foi
// resolvida pelo motor (itens fixos + choices), aqui só traduzimos os
// grants escolhidos em linhas legíveis. Nada é recalculado nem escolhido.

import type { Grant } from "../../types/grants";
import { POWER_BY_ID } from "../data/powers";
import { CREATION_ITEMS } from "../constants/items";
import { SPELLS_BY_ID } from "../constants/spells";

export interface OriginBenefitVM {
  title: string;
  tag: string;
  desc?: string;
  // Escolhas do PRÓPRIO poder (ex.: "Herança" → qual item; "Foco em Perícia"
  // → qual perícia). Só existe em linhas de poder.
  subChoices?: OriginBenefitVM[];
}

// Descrições placeholder do catálogo (começam com "//") não vão pra UI.
function cleanDesc(d: string | undefined): string | undefined {
  const t = d?.trim();
  return t && !t.startsWith("//") ? t : undefined;
}

// Um grant escolhido → linha exibível. null = tipo sem representação visual
// própria aqui (bônus numéricos já aparecem nos totais da ficha).
export function originGrantLabel(g: Grant): OriginBenefitVM | null {
  switch (g.type) {
    case "skill":
      // Sem o atributo-chave: a aba Perícias já mostra isso, repetir aqui é ruído.
      return { title: g.skill, tag: "perícia" };
    case "ability": {
      const p = POWER_BY_ID[g.abilityId];
      return { title: p?.name ?? g.abilityId, tag: "poder", desc: cleanDesc(p?.description) };
    }
    case "item": {
      const def = CREATION_ITEMS[g.itemId];
      return { title: def?.name ?? g.itemId, tag: "item" };
    }
    case "proficiency":
      return { title: g.proficiencyId, tag: "proficiência" };
    case "spell": {
      if (!g.spellId) return null; // { bonusKnown } puro não tem o que exibir aqui
      const s = SPELLS_BY_ID[g.spellId];
      return { title: s?.name ?? g.spellId, tag: "magia" };
    }
    default:
      return null;
  }
}

// choiceIds declarados nos grants de um poder, em qualquer profundidade
// (grantBundle/conditional embrulham grants). Não desce em `choice.options`:
// opções são o que PODE ser escolhido, não o que foi.
function collectChoiceIds(grants: Grant[], out: string[] = []): string[] {
  for (const g of grants) {
    if (g.type === "choice") out.push(g.choiceId);
    else if (g.type === "grantBundle" || g.type === "conditional") collectChoiceIds(g.grants, out);
  }
  return out;
}

// Sub-escolhas resolvidas de um poder (ex.: "heranca:item", "proficiencia:alvo").
// Ressalva do modelo atual: `resolvedChoices` é indexado por choiceId sem
// instância, então um poder REPETÍVEL adquirido também fora da origem (ex.:
// Foco em Perícia pego de novo no level-up) compartilha a mesma chave — a
// sub-escolha exibida aqui é a do choiceId, não necessariamente a da instância
// concedida pela origem.
function powerSubChoices(
  abilityId: string,
  resolvedChoices: Record<string, Grant[]>
): OriginBenefitVM[] {
  const power = POWER_BY_ID[abilityId];
  if (!power) return [];
  return collectChoiceIds(power.grants)
    .flatMap((choiceId) => resolvedChoices[choiceId] ?? [])
    .map(originGrantLabel)
    .filter((x): x is OriginBenefitVM => x !== null);
}

// Todos os choices resolvidos que pertencem a ESTA origem. A origem é dona
// do prefixo dos seus choiceIds (":beneficios", ":item-inicial", ":animal",
// ":poder-combate"…), então o prefixo cobre as variações sem enumerar caso
// a caso. Sub-escolhas de um PODER concedido pela origem (ex.: "heranca:item")
// têm prefixo próprio e ficam de fora — o poder em si já aparece na lista.
export function originBenefits(
  originId: string | null | undefined,
  resolvedChoices: Record<string, Grant[]>
): OriginBenefitVM[] {
  if (!originId) return [];
  return Object.entries(resolvedChoices)
    .filter(([choiceId]) => choiceId.startsWith(`${originId}:`))
    .flatMap(([, grants]) => grants)
    .map((g) => {
      const vm = originGrantLabel(g);
      if (!vm) return null;
      // Poder escolhido como benefício pode ter escolha própria — anexa.
      if (g.type === "ability") {
        const subs = powerSubChoices(g.abilityId, resolvedChoices);
        if (subs.length > 0) return { ...vm, subChoices: subs };
      }
      return vm;
    })
    .filter((x): x is OriginBenefitVM => x !== null);
}
