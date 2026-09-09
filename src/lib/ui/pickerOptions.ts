// src/lib/ui/pickerOptions.ts
import type { EntityQuery, Grant, PendingChoice } from "../../types/grants";
import { resolveEntityQuery, type QueryCatalogs } from "../engine/queryResolver";
import { ATTR_ABBR, skillSummary } from "../constants/skills";
import type { PowerCategory } from "../../types/powers";

// Grupo = filtro (badge) da UI. É 1:1 com PowerCategory: a badge que o
// jogador clica ("Combate", "Destino"…) tem que casar exatamente com a
// categoria do poder, senão o filtro mente — antes, combate/destino/magia/
// concedido eram achatados num único "geral", então clicar numa badge ainda
// trazia poderes de 4 categorias diferentes (no nível 1, os ~65 poderes de
// origem "concedidos" apareciam junto com os gerais).
//
// Isto é SÓ apresentação: quais poderes entram na lista continua sendo
// decidido pela query do choice no motor (ex.: "Substituindo Poderes de
// Classe" — a query de level-up já traz classe + combate/destino/magia/
// tormenta juntos; agora só ficam separáveis na tela).
export type OptionGroup =
  | "classe"
  | "combate"
  | "destino"
  | "magia"
  | "concedido"
  | "tormenta"
  | "raca"
  | "grupo"
  | "pericia"
  | "item";

const POWER_GROUP: Record<PowerCategory, OptionGroup> = {
  class: "classe",
  combat: "combate",
  destiny: "destino",
  magic: "magia",
  granted: "concedido",
  tormenta: "tormenta",
  race: "raca",
  group: "grupo",
};

export const OPTION_GROUP_LABEL: Record<OptionGroup, string> = {
  classe: "Classe",
  combate: "Combate",
  destino: "Destino",
  magia: "Magia",
  concedido: "Concedido",
  tormenta: "Tormenta",
  raca: "Raça",
  grupo: "Grupo",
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
  typeTag?: { label: string; tone: "skill" | "power" | "item" | "spell" };
  state: OptionState;
  reason?: string;
  grant?: Grant;
  // Pré-requisitos do poder em texto — mostrados no card SEMPRE que existirem,
  // não só quando travam a escolha: saber o que o poder exige é parte de
  // decidir se vale a pena mirar nele.
  requirements?: string[];
  inactive?: boolean; // selecionado mas mecanicamente inativo (ex: poder sem símbolo sagrado)
  group?: OptionGroup; // p/ filtro por categoria na UI (badge) — 1:1 com PowerCategory
}

function grantKey(g: Grant): string {
  if (g.type === "item") return g.itemId;
  if (g.type === "ability") return g.abilityId;
  if (g.type === "skill") return g.skill;
  // Sem o spellId, TODA opção de magia caía no fallback `g.type` — dez cards
  // com id "spell" e título "spell" (era o que a tela de Orar mostrava).
  if (g.type === "spell" && g.spellId) return g.spellId;
  return g.type;
}

// Grupo de uma query de poder — só quando ela aponta para UMA categoria
// (ex.: { entity: "power", category: ["tormenta"] }). Query multi-categoria
// (a de level-up) não tem badge única; devolve undefined.
function powerQueryGroup(query: EntityQuery | undefined): OptionGroup | undefined {
  if (!query || query.entity !== "power") return undefined;
  if (!query.category || query.category.length !== 1) return undefined;
  return POWER_GROUP[query.category[0] as PowerCategory];
}

// Identidade de uma opção — a MESMA usada como `OptionVM.id` em grantView.
// Serve pra unir options × query sem repetir card (ver buildPickerOptions).
// Grants sem identidade estável (attribute, skillBonus… — options cruas de
// benefício, ex.: Deformidade do Lefou) NUNCA são deduplicados: recebem uma
// chave posicional, senão duas opções distintas do mesmo tipo viravam uma.
function optionKey(g: Grant, index: number): string {
  switch (g.type) {
    case "item": return `item:${g.itemId}`;
    case "ability": return `ability:${g.abilityId}`;
    case "skill": return `skill:${g.skill}`;
    case "choice": return `choice:${g.choiceId}`;
    case "spell": return g.spellId ? `spell:${g.spellId}` : `#${index}`;
    default: return `#${index}`;
  }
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
      // A etiqueta do card É o label da badge — se divergirem, o jogador
      // filtra por "Combate" e vê cards escritos "Poder", que parece filtro
      // quebrado. Poder fora do catálogo (sem grupo) fica no genérico.
      const label = group ? OPTION_GROUP_LABEL[group] : "Poder";
      return { id: g.abilityId, title: p?.name ?? g.abilityId, description: cleanDesc(p?.description), typeTag: { label, tone: "power" }, group };
    }
    case "spell": {
      const def = catalogs.spells?.find((sp) => sp.id === g.spellId);
      // Etiqueta com o círculo: numa lista de "uma magia divina de 1º
      // círculo" todas têm o mesmo, mas em query `upToMaxCircle` o círculo é
      // o dado que separa uma opção da outra.
      //
      // A TRADIÇÃO entra junto porque há pools que misturam as duas de
      // propósito — Aumentar Repertório (bardo) e Segredos da Natureza
      // (druida) oferecem arcanas ou divinas na mesma lista, e sem dizer qual
      // é qual o jogador escolhe às cegas. "Ambas" não vira rótulo: a magia
      // consta das duas listas, então não há o que distinguir.
      const tradicao = def && def.tradition !== "ambas" ? ` ${def.tradition}` : "";
      const label = def ? `Magia${tradicao} · ${def.circle}º` : "Magia";
      const description = def
        ? [def.descricaoResumida ?? def.description, def.execution, `${def.cost} PM`]
            .filter(Boolean)
            .join(" · ")
        : undefined;
      return {
        id: g.spellId ?? "spell",
        title: def?.name ?? g.spellId ?? "Magia",
        description: cleanDesc(description),
        typeTag: { label, tone: "spell" },
      };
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
    case "choice": {
      // O grupo do card sai da própria query aninhada (ex.: "um poder da
      // Tormenta a sua escolha" → badge Tormenta). Fixá-lo em "geral" jogava
      // o card na badge errada. Sem categoria única identificável, fica sem
      // grupo — aparece só em "Todos".
      const group = powerQueryGroup(g.query);
      return {
        id: g.choiceId,
        title: g.label ?? "Escolha adicional",
        typeTag: { label: group ? OPTION_GROUP_LABEL[group] : "Poder", tone: "power" },
        ...(group ? { group } : {}),
      };
    }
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
  isOwned?: (powerId: string) => boolean,
  // Pré-requisitos do poder em texto: `all` aparece no card, `unmet` vira o
  // motivo do travamento. Ausente → cai no texto genérico de antes.
  prereqs?: (powerId: string) => { all: string[]; unmet: string[] }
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
  // UNIÃO, não concatenação. `choice.options` de um pendingChoice vindo do
  // motor JÁ contém a query resolvida (engine/grants.ts faz o mesmo merge ao
  // enfileirar), então concatenar com a query resolvida de novo aqui repetia
  // TODA opção de pool dinâmica exatamente 2x — os 109 poderes do level-up
  // viravam 218 cards. Dedup por identidade preservando a PRIMEIRA ocorrência:
  // a ordem final é a das options estáticas e, depois, a do catálogo.
  const seenKeys = new Set<string>();
  const rawGrants: Grant[] = [...choice.options, ...queryGrants].filter((g, i) => {
    const key = optionKey(g, i);
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });
  const atLimit = selectedIds.length >= choice.pick;

  const main: OptionVM[] = rawGrants.map((g) => {
    const view = grantView(g, catalogs);
    const selected = selectedIds.includes(view.id);
    const isPower = g.type === "ability";
    const owned = !selected && isPower && isOwned != null && isOwned(g.abilityId);
    const failsPrereq =
      !selected && !owned && isPower && validatePower != null && !validatePower(g.abilityId);
    const requisitos = isPower && prereqs ? prereqs(g.abilityId) : undefined;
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
      ...(requisitos?.all.length ? { requirements: requisitos.all } : {}),
      reason:
        state === "alreadyOwned"
          ? "já adquirido"
          : state === "lockedPrereq"
          ? requisitos?.unmet.length
            ? `falta: ${requisitos.unmet.join(" · ")}`
            : "pré-requisitos não cumpridos"
          : state === "lockedLimit"
          ? `limite ${choice.pick}/${choice.pick} atingido`
          : undefined,
    };
  });

  // Uma perícia em colisão que (por dado inconsistente) também esteja nas
  // options não pode virar dois cards — o card "já treinada" só entra se a
  // perícia não apareceu antes.
  const colliding: OptionVM[] = (choice.collidingSkills ?? [])
    .filter((skill, i, arr) => arr.indexOf(skill) === i && !seenKeys.has(`skill:${skill}`))
    .map((skill) => ({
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
    // A troca aponta para uma pool multi-categoria (combate/destino/magia/
    // tormenta), então não pertence a UMA badge — fica sem grupo, visível em
    // "Todos". Se a pool for de categoria única, herda a badge dela.
    const swapGroup = to.type === "choice" ? powerQueryGroup(to.query) : undefined;
    swap.push({
      id,
      title: "Trocar por um poder geral",
      typeTag: { label: "Troca", tone: "power" },
      ...(swapGroup ? { group: swapGroup } : {}),
      state,
      grant: to,
      reason: state === "lockedLimit" ? `limite ${choice.pick}/${choice.pick} atingido` : undefined,
    });
  }

  return [...main, ...colliding, ...swap];
}
