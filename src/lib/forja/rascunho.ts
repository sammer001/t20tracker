// ============================================================
// FORJA — o rascunho que o editor manipula
// ============================================================
// O editor trabalha sobre um objeto plano (campos de formulário) e só na hora
// de gravar o converte para o `payload` do banco. A conversão passa pelo mesmo
// leitor que a ficha e a lista usam (lerPoderDaForja/lerItemDaForja): o que o
// editor aceita é exatamente o que a leitura aceita. Não existe um terceiro
// validador para divergir dos outros dois.

import type { Prerequisite, Power } from "../../types/powers";
import type { CreationItemDef, EquipSlot } from "../constants/items";
import { temOndeLigar } from "../ui/activeAbilities";
import {
  CATEGORIAS_DE_ITEM,
  CATEGORIAS_DE_PODER,
  lerItemDaForja,
  lerPoderDaForja,
} from "./schemas";

export type TipoDaForja = "poder" | "item";
export type CategoriaDePoder = (typeof CATEGORIAS_DE_PODER)[number];
export type CategoriaDeItem = (typeof CATEGORIAS_DE_ITEM)[number];

export const ROTULO_DA_CATEGORIA_DE_PODER: Record<CategoriaDePoder, string> = {
  combat: "Combate",
  destiny: "Destino",
  magic: "Magia",
  tormenta: "Tormenta",
  granted: "Concedido",
};

export const ROTULO_DA_CATEGORIA_DE_ITEM: Record<CategoriaDeItem, string> = {
  weapon: "Arma",
  armor: "Armadura",
  shield: "Escudo",
  gear: "Equipamento",
};

// Onde o item vai por padrão ao escolher a categoria. O autor pode trocar
// (um anel é "gear" que vai no slot de anel).
export const SLOT_PADRAO: Record<CategoriaDeItem, EquipSlot> = {
  weapon: "mainHand",
  armor: "body",
  shield: "offHand",
  gear: "none",
};

export interface CamposDeItem {
  category: CategoriaDeItem;
  equipSlot: EquipSlot;
  weight: number;
  price: string;
  spaces: number | null;
  damage: string;
  critMargin: number | null;
  critMultiplier: number | null;
  weaponCategory: "simples" | "marcial" | "exotica" | "fogo" | null;
  defenseBonus: number | null;
  armorPenalty: number | null;
  // Só armadura escolhe; escudo é sempre "escudo" (é o que cruza com a
  // proficiência de escudos da classe).
  armorCategory: "leve" | "pesada";
  traits: string[];
}

export interface RascunhoDaForja {
  kind: TipoDaForja;
  name: string;
  description: string;
  // Poder
  category: CategoriaDePoder;
  ativo: boolean;
  repetivel: boolean;
  prerequisites: Prerequisite[];
  // Item
  item: CamposDeItem;
  // Os dois: a lista crua, que é o que o modo avançado edita.
  grants: unknown[];
}

export function itemVazio(category: CategoriaDeItem = "weapon"): CamposDeItem {
  return {
    category,
    equipSlot: SLOT_PADRAO[category],
    weight: 1,
    price: "",
    spaces: null,
    damage: category === "weapon" ? "1d6" : "",
    critMargin: null,
    critMultiplier: null,
    weaponCategory: category === "weapon" ? "simples" : null,
    defenseBonus: category === "armor" || category === "shield" ? 1 : null,
    armorPenalty: category === "armor" || category === "shield" ? 0 : null,
    armorCategory: "leve",
    traits: [],
  };
}

export function rascunhoVazio(kind: TipoDaForja): RascunhoDaForja {
  return {
    kind,
    name: "",
    description: "",
    category: "combat",
    ativo: false,
    repetivel: false,
    prerequisites: [],
    item: itemVazio(),
    grants: [],
  };
}

// ─── Banco → rascunho ───────────────────────────────────────────
// Tolerante: é o caminho de ABRIR para editar. Um campo estranho vira o
// padrão, e a validação ao salvar mostra o resto.

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string => (typeof v === "string" ? v : "");

export function rascunhoDaLinha(linha: {
  kind: string;
  name: string;
  description: string | null;
  payload: unknown;
}): RascunhoDaForja {
  const kind: TipoDaForja = linha.kind === "item" ? "item" : "poder";
  const p = (typeof linha.payload === "object" && linha.payload !== null ? linha.payload : {}) as Record<string, unknown>;
  const base = rascunhoVazio(kind);
  const grants = Array.isArray(p.grants) ? p.grants : [];

  if (kind === "poder") {
    const category = (CATEGORIAS_DE_PODER as readonly string[]).includes(str(p.category))
      ? (p.category as CategoriaDePoder)
      : base.category;
    return {
      ...base,
      name: linha.name,
      description: linha.description ?? "",
      category,
      ativo: p.activation === "active",
      repetivel: p.repeatable === true,
      prerequisites: Array.isArray(p.prerequisites) ? (p.prerequisites as Prerequisite[]) : [],
      grants,
    };
  }

  const category = (CATEGORIAS_DE_ITEM as readonly string[]).includes(str(p.category))
    ? (p.category as CategoriaDeItem)
    : "gear";
  const vazio = itemVazio(category);
  return {
    ...base,
    name: linha.name,
    description: linha.description ?? "",
    item: {
      category,
      equipSlot: (str(p.equipSlot) as EquipSlot) || vazio.equipSlot,
      weight: num(p.weight) ?? 0,
      price: str(p.price),
      spaces: num(p.spaces),
      damage: str(p.damage),
      critMargin: num(p.critMargin),
      critMultiplier: num(p.critMultiplier),
      weaponCategory: (["simples", "marcial", "exotica", "fogo"] as const).find((c) => c === p.weaponCategory) ?? null,
      defenseBonus: num(p.defenseBonus),
      armorPenalty: num(p.armorPenalty),
      armorCategory: p.armorCategory === "pesada" ? "pesada" : "leve",
      traits: Array.isArray(p.traits) ? p.traits.filter((t): t is string => typeof t === "string") : [],
    },
    grants,
  };
}

// ─── Rascunho → banco ───────────────────────────────────────────

export interface ParaGravar {
  kind: TipoDaForja;
  name: string;
  description: string;
  payload: Record<string, unknown>;
}

export function paraGravar(r: RascunhoDaForja): ParaGravar {
  const cabecalho = { kind: r.kind, name: r.name.trim(), description: r.description.trim() };
  if (r.kind === "poder") {
    return {
      ...cabecalho,
      payload: {
        category: r.category,
        prerequisites: r.prerequisites,
        grants: r.grants,
        ...(r.ativo ? { activation: "active" } : {}),
        ...(r.repetivel ? { repeatable: true } : {}),
      },
    };
  }

  const it = r.item;
  const arma = it.category === "weapon";
  const protecao = it.category === "armor" || it.category === "shield";
  // Só o que faz sentido para a categoria vai para o banco: um dano esquecido
  // num campo escondido não pode virar mecânica de uma armadura.
  const payload: Record<string, unknown> = {
    category: it.category,
    equipSlot: it.equipSlot,
    weight: it.weight,
    price: it.price.trim(),
    grants: r.grants,
  };
  if (it.spaces !== null) payload.spaces = it.spaces;
  if (it.traits.length) payload.traits = it.traits;
  if (arma) {
    if (it.damage.trim()) payload.damage = it.damage.trim();
    if (it.critMargin !== null) payload.critMargin = it.critMargin;
    if (it.critMultiplier !== null) payload.critMultiplier = it.critMultiplier;
    if (it.weaponCategory) payload.weaponCategory = it.weaponCategory;
  }
  if (protecao) {
    if (it.defenseBonus !== null) payload.defenseBonus = it.defenseBonus;
    if (it.armorPenalty !== null) payload.armorPenalty = it.armorPenalty;
    payload.armorCategory = it.category === "shield" ? "escudo" : it.armorCategory;
  }
  return { ...cabecalho, payload };
}

// ─── Verificação ────────────────────────────────────────────────

export type ConteudoVerificado =
  | { kind: "poder"; valor: Power }
  | { kind: "item"; valor: CreationItemDef };

export interface Verificacao {
  /** O que a leitura produziria — é o que a prévia aplica. */
  conteudo: ConteudoVerificado | null;
  /** Vazio = pode salvar. */
  problemas: string[];
}

/**
 * Passa o rascunho pelo mesmo leitor da ficha. Salvar exige zero problemas:
 * no editor, "o efeito quebrado cai fora" seria perder trabalho do autor em
 * silêncio — aqui ele vê o problema e decide.
 */
export function verificarRascunho(r: RascunhoDaForja, id = "rascunho"): Verificacao {
  const g = paraGravar(r);
  const linha = { id, name: g.name, description: g.description, payload: g.payload };
  if (r.kind === "poder") {
    const { valor, problemas } = lerPoderDaForja(linha);
    // Poder ativo só vale enquanto ligado, e a ficha só mostra botão de ligar
    // para efeitos de ataque, dano, Defesa, resistência, perícia ou cura. Fora
    // disso o poder nunca faria nada — melhor dizer agora do que na mesa.
    if (valor && r.ativo && valor.grants.length > 0 && !temOndeLigar(valor.grants)) {
      problemas.push(
        "poder ativo precisa de pelo menos um efeito de ataque, dano, Defesa, resistência, atributo, perícia ou cura — é onde a ficha mostra o botão de ligar. Para PV, PM ou deslocamento, deixe o poder passivo."
      );
    }
    return { conteudo: valor ? { kind: "poder", valor } : null, problemas };
  }
  const { valor, problemas } = lerItemDaForja(linha);
  return { conteudo: valor ? { kind: "item", valor } : null, problemas };
}
