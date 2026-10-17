// ============================================================
// FORJA — efeitos que o formulário guiado sabe montar
// ============================================================
// O editor guarda os efeitos como a lista de grants crua (é ela que vai para
// o banco e que o modo avançado edita em JSON). O formulário guiado não tem
// modelo próprio: ele RECONHECE os grants que sabe mostrar como campos e deixa
// os outros como "efeito avançado". Assim os dois modos nunca divergem — não há
// conversão de ida e volta que possa perder informação.
//
// Guiado = os tipos que cobrem a maior parte do homebrew ("+2 em Luta", "+1
// Defesa com escudo", "resistência a fogo 5"), com valor NUMÉRICO. Escala por
// nível, por atributo etc. continua disponível — pelo JSON.

import type { AttrKey, Grant, MovementMode, Predicate, SenseKind } from "../../types/grants";

export type TipoGuiado =
  | "attribute"
  | "skillBonus"
  | "skill"
  | "defense"
  | "pv"
  | "pm"
  | "resistance"
  | "movement"
  | "attackBonus"
  | "damageBonus"
  | "sense"
  | "proficiency";

export const TIPOS_GUIADOS: { tipo: TipoGuiado; rotulo: string }[] = [
  { tipo: "attribute", rotulo: "Atributo" },
  { tipo: "skillBonus", rotulo: "Bônus em perícia" },
  { tipo: "skill", rotulo: "Treinar perícia" },
  { tipo: "defense", rotulo: "Defesa" },
  { tipo: "pv", rotulo: "Pontos de vida" },
  { tipo: "pm", rotulo: "Pontos de mana" },
  { tipo: "resistance", rotulo: "Resistência a dano" },
  { tipo: "movement", rotulo: "Deslocamento" },
  { tipo: "attackBonus", rotulo: "Bônus de ataque" },
  { tipo: "damageBonus", rotulo: "Bônus de dano" },
  { tipo: "sense", rotulo: "Sentido" },
  { tipo: "proficiency", rotulo: "Proficiência" },
];

/** O grant que o botão "adicionar" cria, já válido para o validador. */
export function efeitoNovo(tipo: TipoGuiado): Grant {
  switch (tipo) {
    case "attribute": return { type: "attribute", attr: "str", value: 1 };
    case "skillBonus": return { type: "skillBonus", skill: "Luta", value: 2 };
    case "skill": return { type: "skill", skill: "Atletismo" };
    case "defense": return { type: "defense", value: 1 };
    case "pv": return { type: "pv", value: 5 };
    case "pm": return { type: "pm", value: 2 };
    case "resistance": return { type: "resistance", damageType: "fogo", value: 5 };
    case "movement": return { type: "movement", mode: "walk", value: 3, kind: "bonus" };
    case "attackBonus": return { type: "attackBonus", source: { flat: 1 } };
    case "damageBonus": return { type: "damageBonus", source: { flat: 1 } };
    case "sense": return { type: "sense", sense: "darkvision" };
    case "proficiency": return { type: "proficiency", proficiencyId: "martial-weapons" };
  }
}

// ─── Vocabulários dos campos ────────────────────────────────────

// Valor sem acento, como a maior parte do catálogo grava (`acido`, `trovao`);
// o rótulo é o que a tela mostra. "geral" é a RD que vale contra tudo.
export const TIPOS_DE_DANO: { valor: string; rotulo: string }[] = [
  { valor: "geral", rotulo: "geral (RD)" },
  { valor: "corte", rotulo: "corte" },
  { valor: "impacto", rotulo: "impacto" },
  { valor: "perfuracao", rotulo: "perfuração" },
  { valor: "fogo", rotulo: "fogo" },
  { valor: "frio", rotulo: "frio" },
  { valor: "eletricidade", rotulo: "eletricidade" },
  { valor: "acido", rotulo: "ácido" },
  { valor: "trovao", rotulo: "trovão" },
  { valor: "luz", rotulo: "luz" },
  { valor: "trevas", rotulo: "trevas" },
  { valor: "veneno", rotulo: "veneno" },
  { valor: "psiquico", rotulo: "psíquico" },
  { valor: "essencia", rotulo: "essência" },
];

export const MODOS_DE_DESLOCAMENTO: { valor: MovementMode; rotulo: string }[] = [
  { valor: "walk", rotulo: "a pé" },
  { valor: "fly", rotulo: "voo" },
  { valor: "swim", rotulo: "natação" },
  { valor: "climb", rotulo: "escalada" },
];

export const SENTIDOS: { valor: SenseKind; rotulo: string }[] = [
  { valor: "lowlight", rotulo: "Visão na penumbra" },
  { valor: "darkvision", rotulo: "Visão no escuro" },
];

// Grupos de arma que o catálogo usa (constants/items.ts, `groups`). Vazio =
// qualquer arma.
export const GRUPOS_DE_ARMA: { valor: string; rotulo: string }[] = [
  { valor: "", rotulo: "qualquer arma" },
  { valor: "melee", rotulo: "corpo a corpo" },
  { valor: "ranged", rotulo: "à distância" },
  { valor: "light-melee", rotulo: "leves corpo a corpo" },
  { valor: "unarmed", rotulo: "desarmado" },
  { valor: "natural", rotulo: "armas naturais" },
  { valor: "firearms", rotulo: "armas de fogo" },
];

// ─── Reconhecer o que é guiado ──────────────────────────────────

function numero(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/**
 * O grant cabe nos campos do formulário? Só formas com valor numérico e sem
 * campos extras que o formulário não mostraria — editar pelo formulário não
 * pode apagar em silêncio algo que o autor escreveu no JSON.
 */
export function ehGuiado(g: unknown): g is Grant {
  if (typeof g !== "object" || g === null) return false;
  const r = g as Record<string, unknown>;
  const chaves = Object.keys(r).sort().join(",");
  switch (r.type) {
    case "attribute": return chaves === "attr,type,value" && numero(r.value);
    case "skillBonus": return chaves === "skill,type,value" && numero(r.value);
    case "skill": return chaves === "skill,type";
    case "defense": return chaves === "type,value" && numero(r.value);
    case "pv": return chaves === "type,value" && numero(r.value);
    case "pm": return chaves === "type,value" && numero(r.value);
    case "resistance": return chaves === "damageType,type,value" && numero(r.value);
    case "movement": return chaves === "kind,mode,type,value" && numero(r.value) && r.kind === "bonus";
    case "attackBonus":
    case "damageBonus": {
      const fonte = r.source as Record<string, unknown> | undefined;
      const fonteFixa = !!fonte && Object.keys(fonte).join() === "flat" && numero(fonte.flat);
      return fonteFixa && (chaves === "source,type" || chaves === "source,type,weaponGroup");
    }
    case "sense": return chaves === "sense,type";
    case "proficiency": return chaves === "proficiencyId,type";
    default: return false;
  }
}

// ─── Condição simples ("só quando…") ────────────────────────────

export type CondicaoSimples =
  | { tipo: "escudo" }
  | { tipo: "armadura" }
  | { tipo: "sem-armadura" }
  | { tipo: "nivel"; valor: number }
  | { tipo: "atributo"; attr: AttrKey; valor: number };

export const CONDICOES: { tipo: CondicaoSimples["tipo"]; rotulo: string }[] = [
  { tipo: "escudo", rotulo: "empunhando escudo" },
  { tipo: "armadura", rotulo: "usando armadura" },
  { tipo: "sem-armadura", rotulo: "sem armadura" },
  { tipo: "nivel", rotulo: "a partir do nível" },
  { tipo: "atributo", rotulo: "com atributo mínimo" },
];

export function predicadoDaCondicao(c: CondicaoSimples): Predicate {
  switch (c.tipo) {
    case "escudo": return { equipped: "escudo" };
    case "armadura": return { equipped: "armadura" };
    case "sem-armadura": return { not: { equipped: "armadura" } };
    case "nivel": return { levelAtLeast: c.valor };
    case "atributo": return { attrAtLeast: { attr: c.attr, value: c.valor } };
  }
}

export function condicaoDoPredicado(p: unknown): CondicaoSimples | null {
  if (typeof p !== "object" || p === null) return null;
  const r = p as Record<string, unknown>;
  const chaves = Object.keys(r);
  if (chaves.length !== 1) return null;
  if (r.equipped === "escudo") return { tipo: "escudo" };
  if (r.equipped === "armadura") return { tipo: "armadura" };
  if (typeof r.not === "object" && r.not !== null) {
    const n = r.not as Record<string, unknown>;
    if (Object.keys(n).length === 1 && n.equipped === "armadura") return { tipo: "sem-armadura" };
    return null;
  }
  if (numero(r.levelAtLeast)) return { tipo: "nivel", valor: r.levelAtLeast };
  if (typeof r.attrAtLeast === "object" && r.attrAtLeast !== null) {
    const a = r.attrAtLeast as Record<string, unknown>;
    if (typeof a.attr === "string" && numero(a.value) && Object.keys(a).length === 2) {
      return { tipo: "atributo", attr: a.attr as AttrKey, valor: a.value };
    }
  }
  return null;
}

/** Um efeito como o formulário o mostra: o grant e, se houver, a condição. */
export interface EfeitoGuiado {
  grant: Grant;
  condicao: CondicaoSimples | null;
}

/**
 * Lê um item da lista de efeitos para o formulário. `null` = não é guiado
 * (vai como "efeito avançado", editável só no JSON).
 */
export function lerEfeitoGuiado(g: unknown): EfeitoGuiado | null {
  if (ehGuiado(g)) return { grant: g, condicao: null };
  if (typeof g !== "object" || g === null) return null;
  const r = g as Record<string, unknown>;
  if (r.type !== "conditional" || Object.keys(r).length !== 3) return null;
  if (!Array.isArray(r.grants) || r.grants.length !== 1 || !ehGuiado(r.grants[0])) return null;
  const condicao = condicaoDoPredicado(r.when);
  return condicao ? { grant: r.grants[0], condicao } : null;
}

/** O inverso de lerEfeitoGuiado: o que vai para a lista de grants. */
export function gravarEfeitoGuiado(e: EfeitoGuiado): Grant {
  if (!e.condicao) return e.grant;
  return { type: "conditional", when: predicadoDaCondicao(e.condicao), grants: [e.grant] };
}

// ─── Em texto ───────────────────────────────────────────────────
// Para quem decide sem abrir o editor: o mestre lendo uma proposta. Cobre o
// que o formulário monta; o resto aparece como "efeito avançado", sem fingir
// que entendeu.

const sinal = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
const rotuloDe = <T extends string>(lista: { valor: T; rotulo: string }[], v: string) =>
  lista.find((x) => x.valor === v)?.rotulo ?? v;
const ATRIBUTO: Record<string, string> = { str: "Força", dex: "Destreza", con: "Constituição", int: "Inteligência", wis: "Sabedoria", cha: "Carisma" };

function descreverGuiado(g: Grant): string {
  switch (g.type) {
    case "attribute": return `${sinal(g.value)} ${ATRIBUTO[g.attr] ?? g.attr}`;
    case "skillBonus": return `${sinal(typeof g.value === "number" ? g.value : 0)} em ${g.skill === "*" ? "todas as perícias" : g.skill}`;
    case "skill": return `treinado em ${g.skill}`;
    case "defense": return `${sinal(typeof g.value === "number" ? g.value : 0)} Defesa`;
    case "pv": return `${sinal(typeof g.value === "number" ? g.value : 0)} PV`;
    case "pm": return `${sinal(typeof g.value === "number" ? g.value : 0)} PM`;
    case "resistance": {
      const v = typeof g.value === "number" ? g.value : 0;
      return g.damageType === "geral" ? `RD ${v}` : `resistência a ${rotuloDe(TIPOS_DE_DANO, g.damageType)} ${v}`;
    }
    case "movement": return `${sinal(g.value)}m de deslocamento${g.mode === "walk" ? "" : ` (${rotuloDe(MODOS_DE_DESLOCAMENTO, g.mode)})`}`;
    case "attackBonus":
    case "damageBonus": {
      const n = "flat" in g.source ? g.source.flat : 0;
      const alvo = g.weaponGroup ? ` (${rotuloDe(GRUPOS_DE_ARMA, g.weaponGroup)})` : "";
      return `${sinal(n)} ${g.type === "attackBonus" ? "no ataque" : "no dano"}${alvo}`;
    }
    case "sense": return rotuloDe(SENTIDOS, g.sense);
    case "proficiency": return `proficiência: ${g.proficiencyId}`;
    default: return g.type;
  }
}

function descreverCondicao(c: CondicaoSimples): string {
  switch (c.tipo) {
    case "escudo": return "empunhando escudo";
    case "armadura": return "usando armadura";
    case "sem-armadura": return "sem armadura";
    case "nivel": return `a partir do nível ${c.valor}`;
    case "atributo": return `com ${ATRIBUTO[c.attr] ?? c.attr} ${c.valor} ou mais`;
  }
}

/** "+2 Defesa (só empunhando escudo)", ou "efeito avançado (…)" para o resto. */
export function descreverEfeito(g: unknown): string {
  const guiado = lerEfeitoGuiado(g);
  if (guiado) {
    const texto = descreverGuiado(guiado.grant);
    return guiado.condicao ? `${texto} (só ${descreverCondicao(guiado.condicao)})` : texto;
  }
  const tipo = typeof g === "object" && g !== null ? String((g as { type?: unknown }).type ?? "?") : "?";
  return `efeito avançado (${tipo})`;
}
