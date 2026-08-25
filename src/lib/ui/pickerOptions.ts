// src/lib/ui/pickerOptions.ts
import type { Grant, PendingChoice } from "../../types/grants";
import { resolveEntityQuery, type QueryCatalogs } from "../engine/queryResolver";
import { ATTR_ABBR, skillSummary } from "../constants/skills";
import type { PowerCategory } from "../../types/powers";

// Agrupamento amplo p/ filtro da UI. Poderes de combate/destino/magia/
// concedido caem em "geral" (mesmo "pool" que o jogador pode escolher no
// lugar de um poder de classe — ver "Substituindo Poderes de Classe").
export type OptionGroup = "classe" | "geral" | "tormenta" | "pericia" | "item";

const POWER_GROUP: Record<PowerCategory, OptionGroup> = {
  class: "classe",
  tormenta: "tormenta",
  combat: "geral",
  destiny: "geral",
  magic: "geral",
  granted: "geral",
};

export const OPTION_GROUP_LABEL: Record<OptionGroup, string> = {
  classe: "Classe",
  geral: "Geral",
  tormenta: "Tormenta",
  pericia: "Perícias",
  item: "Itens",
};

export type OptionState =
  | "selected"
  | "available"
  | "lockedLimit"
  | "alreadyOwned"
  | "lockedPrereq";

export interface OptionVM {
  id: string;
  title: string;
  description?: string;
  typeTag?: { label: string; tone: "skill" | "power" | "item" };
  state: OptionState;
  reason?: string;
  grant?: Grant;
  inactive?: boolean; // selecionado mas mecanicamente inativo (ex: poder sem símbolo sagrado)
  group?: OptionGroup; // p/ filtro por categoria na UI (classe/geral/tormenta/perícia/item)
}

function grantKey(g: Grant): string {
  if (g.type === "item") return g.itemId;
  if (g.type === "ability") return g.abilityId;
  if (g.type === "skill") return g.skill;
  return g.type;
}

// Descrições placeholder do catálogo (começam com "//") não vão pra UI.
function cleanDesc(d: string | undefined): string | undefined {
  return d && !d.trimStart().startsWith("//") ? d : undefined;
}

function grantView(
  g: Grant,
  catalogs: QueryCatalogs
): Pick<OptionVM, "id" | "title" | "description" | "typeTag" | "group"> {
  switch (g.type) {
    case "item": {
      const def = catalogs.items[g.itemId];
      const description = def?.damage
        ? `Dano ${def.damage} · crítico ${def.critMargin ?? 20}-20/×${def.critMultiplier ?? 2}`
        : undefined;
      return { id: g.itemId, title: def?.name ?? g.itemId, description, typeTag: { label: "Item", tone: "item" }, group: "item" };
    }
    case "ability": {
      const p = catalogs.powers?.find((pw) => pw.id === g.abilityId);
      const group = p ? POWER_GROUP[p.category] : undefined;
      const label = p?.category === "class" ? "Classe" : p?.category === "tormenta" ? "Tormenta" : "Poder";
      return { id: g.abilityId, title: p?.name ?? g.abilityId, description: cleanDesc(p?.description), typeTag: { label, tone: "power" }, group };
    }
    case "skill": {
      const def = catalogs.skills?.[g.skill];
      const label = def ? `Perícia · ${ATTR_ABBR[def.attr]}` : "Perícia";
      return { id: g.skill, title: g.skill, description: cleanDesc(def && skillSummary(def)), typeTag: { label, tone: "skill" }, group: "pericia" };
    }
    // Escolha ANINHADA como uma opção do bloco (ex.: origem "Guarda":
    // "duas perícias/poderes nomeados OU um poder de combate à escolha" —
    // a última é UM card compacto aqui; a lista real de poderes de combate
    // só aparece depois, como pendingChoice próprio (choiceId = g.choiceId),
    // via o mesmo mecanismo recursivo que já resolve itemChoice de arma/
    // armadura de origem. Sem isso, espalhar a query inteira (ex.: TODOS os
    // poderes de combate) direto nesta tela lotava a lista de escolher.
    case "choice":
      return { id: g.choiceId, title: g.label ?? "Escolha adicional", typeTag: { label: "Poder", tone: "power" }, group: "geral" };
    default:
      return { id: grantKey(g), title: grantKey(g) };
  }
}

// validatePower / isOwned: opcionais, só afetam opções de PODER ({type:"ability"}):
//   • validatePower(id)=false → poder inelegível (pré-requisitos) → travado (lockedPrereq).
//   • isOwned(id)=true → poder de escolha única já adquirido → travado (alreadyOwned).
//     (o chamador exclui os repetíveis; ver Power.repeatable.)
// Sem eles (choices de perícia/item, ou creation antes de haver personagem) o
// comportamento é o antigo.
export function buildPickerOptions(
  choice: PendingChoice,
  catalogs: QueryCatalogs,
  selectedIds: string[],
  validatePower?: (powerId: string) => boolean,
  isOwned?: (powerId: string) => boolean
): OptionVM[] {
  // query é resolvido de novo aqui (catálogo pode ter mudado desde que o
  // pendingChoice foi montado), mas collidingSkills já foi filtrado por
  // grants.ts — sem excluir de novo, a perícia já treinada aparece 2x
  // (uma vinda da query "disponível", outra de `colliding` "já treinada").
  // ADITIVO a `choice.options` (não substitui) — mesmo comportamento do
  // resolvedor real (case "choice" em engine/grants.ts: allOptions =
  // [...options, ...queryOptions]). Sem isso, uma origem com opções fixas
  // + query (ex.: heroi-campones "Instrumentos de Ofício" + query de arma
  // simples, ou "duas perícias/poderes nomeados ou um poder de categoria X
  // à escolha") perdia as opções fixas na tela — só a query aparecia.
  const queryGrants: Grant[] = choice.query
    ? resolveEntityQuery(choice.query, catalogs).filter(
        (g) => !(g.type === "skill" && choice.collidingSkills?.includes(g.skill))
      )
    : [];
  const rawGrants: Grant[] = [...choice.options, ...queryGrants];
  const atLimit = selectedIds.length >= choice.pick;

  const main: OptionVM[] = rawGrants.map((g) => {
    const view = grantView(g, catalogs);
    const selected = selectedIds.includes(view.id);
    const isPower = g.type === "ability";
    const owned = !selected && isPower && isOwned != null && isOwned(g.abilityId);
    const failsPrereq =
      !selected && !owned && isPower && validatePower != null && !validatePower(g.abilityId);
    const state: OptionState = selected
      ? "selected"
      : owned
      ? "alreadyOwned"
      : failsPrereq
      ? "lockedPrereq"
      : atLimit
      ? "lockedLimit"
      : "available";
    return {
      ...view,
      grant: g,
      state,
      reason:
        state === "alreadyOwned"
          ? "já adquirido"
          : state === "lockedPrereq"
          ? "pré-requisitos não cumpridos"
          : state === "lockedLimit"
          ? `limite ${choice.pick}/${choice.pick} atingido`
          : undefined,
    };
  });

  const colliding: OptionVM[] = (choice.collidingSkills ?? []).map((skill) => ({
    id: skill,
    title: skill,
    typeTag: { label: "Perícia", tone: "skill" as const },
    state: "alreadyOwned" as const,
    reason: "já treinada",
    grant: { type: "skill", skill } as Grant,
    group: "pericia" as const,
  }));

  // Parte D (troca): choices como "Versátil" do Humano dizem no texto que dá
  // pra trocar uma das perícias por um poder geral, mas isso nunca virou uma
  // opção clicável — o jogador só via perícias. `swappable.to` já é o choice
  // aninhado certo (ex.: "escolha 1 poder"); representamos a troca como mais
  // UMA opção deste mesmo picker, ocupando 1 dos `pick` slots. Ao ser
  // escolhida, o grant salvo é o choice aninhado — apply() no motor já sabe
  // recursar em `resolvedChoices` e vai enfileirar o próximo pendingChoice
  // (a escolha do poder em si) sozinho, sem mudança nenhuma no motor.
  const swap: OptionVM[] = [];
  if (choice.swappable) {
    const to = choice.swappable.to;
    const id = `swap:${to.type === "choice" ? to.choiceId : grantKey(to)}`;
    const selected = selectedIds.includes(id);
    const state: OptionState = selected ? "selected" : atLimit ? "lockedLimit" : "available";
    swap.push({
      id,
      title: "Trocar por um poder geral",
      typeTag: { label: "Troca", tone: "power" },
      group: "geral",
      state,
      grant: to,
      reason: state === "lockedLimit" ? `limite ${choice.pick}/${choice.pick} atingido` : undefined,
    });
  }

  return [...main, ...colliding, ...swap];
}
