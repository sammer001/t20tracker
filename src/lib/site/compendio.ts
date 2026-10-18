// ============================================================
// COMPÊNDIO — os catálogos do jogo como entradas pesquisáveis
// ============================================================
// Puro e testável: nenhum JSX e nenhum banco aqui. Cada categoria lê o
// catálogo que o motor já usa (SPELLS, CREATION_ITEMS, ALL_POWERS…) e o
// achata numa forma só — nome, resumo, chips e facetas de filtro —, para que
// uma página genérica liste qualquer uma delas. Nada é copiado: o compêndio
// mostra exatamente o que a ficha conhece.
//
// Classes e raças NÃO estão aqui como categorias: já têm páginas próprias em
// /regras (e as raças vêm do banco). O compêndio só aponta para elas.

import { SPELLS, spellFull, spellHasMore, spellSummary, type SpellDef } from "../constants/spells";
import { ALL_SCHOOLS } from "../constants/spellSchools";
import { CATEGORY_LABEL, CREATION_ITEMS, TIER_META, formatCritProfile, type CreationItemDef, type ItemCategory } from "../constants/items";
import { ALL_POWERS } from "../data/powers";
import { ORIGIN_POWERS } from "../data/powers/origin";
import { GRANTED_POWERS, GRANTED_POWER_BY_ID } from "../data/grantedPowers";
import { ORIGINS } from "../constants/origins";
import { DIVINDADES } from "../data/divindades";
import { CLASS_DEFS } from "../data/classes";
import { CORE_BOOK } from "../constants/books";
import { descricaoUtil } from "../ui/descricao";
import type { PowerCategory } from "../../types/powers";

export interface EntradaDoCompendio {
  /** Única dentro da categoria (vira `key` e âncora). */
  chave: string;
  nome: string;
  resumo?: string;
  /** Texto completo, quando há mais que o resumo — abre sob demanda. */
  detalhe?: string;
  chips: string[];
  livro: string;
  /** Faceta → valores. Lista porque uma magia "ambas" é arcana E divina. */
  facetas: Record<string, string[]>;
}

export interface Faceta {
  chave: string;
  rotulo: string;
  opcoes: { valor: string; rotulo: string }[];
}

export interface CategoriaDoCompendio {
  slug: string;
  titulo: string;
  descricao: string;
  facetas: Faceta[];
  entradas: () => EntradaDoCompendio[];
}

// ─── Busca ──────────────────────────────────────────────────────

/** Minúsculas e sem acento: "mísseis" acha "Mísseis Mágicos" e "misseis". */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/**
 * Filtra por texto e facetas. Quem casa pelo NOME vem antes de quem casa só
 * pela descrição — buscar "fogo" deve mostrar "Bola de Fogo" antes de uma
 * magia que só cita fogo no texto.
 */
export function filtrar(
  entradas: EntradaDoCompendio[],
  { q = "", facetas = {} }: { q?: string; facetas?: Record<string, string | undefined> },
): EntradaDoCompendio[] {
  const termo = normalizar(q);
  const ativas = Object.entries(facetas).filter((par): par is [string, string] => !!par[1]);
  const passaFacetas = (e: EntradaDoCompendio) =>
    ativas.every(([chave, valor]) => e.facetas[chave]?.includes(valor));

  if (!termo) return entradas.filter(passaFacetas);

  const peloNome: EntradaDoCompendio[] = [];
  const peloTexto: EntradaDoCompendio[] = [];
  for (const e of entradas) {
    if (!passaFacetas(e)) continue;
    if (normalizar(e.nome).includes(termo)) peloNome.push(e);
    else if (normalizar(`${e.resumo ?? ""} ${e.detalhe ?? ""}`).includes(termo)) peloTexto.push(e);
  }
  return [...peloNome, ...peloTexto];
}

export const POR_PAGINA = 48;

export function paginar<T>(itens: T[], pagina: number): { itens: T[]; pagina: number; totalDePaginas: number } {
  const totalDePaginas = Math.max(1, Math.ceil(itens.length / POR_PAGINA));
  const atual = Math.min(Math.max(1, Math.floor(pagina) || 1), totalDePaginas);
  return { itens: itens.slice((atual - 1) * POR_PAGINA, atual * POR_PAGINA), pagina: atual, totalDePaginas };
}

// ─── Magias ─────────────────────────────────────────────────────

const ROTULO_DA_TRADICAO = { arcana: "Arcana", divina: "Divina" } as const;

function circuloRotulo(c: number): string {
  return c === 0 ? "Truque" : `${c}º círculo`;
}

function magia(s: SpellDef): EntradaDoCompendio {
  const tradicoes = s.tradition === "ambas" ? ["arcana", "divina"] : [s.tradition];
  const resumo = descricaoUtil(spellSummary(s));
  const completo = descricaoUtil(spellFull(s));
  const extras = (s.enhancements ?? [])
    .map((a) => descricaoUtil(a.descricao) && `+${a.custoPm} PM: ${a.descricao}`)
    .filter(Boolean);
  const detalhe = [spellHasMore(s) ? completo : undefined, ...extras].filter(Boolean).join("\n\n");
  return {
    chave: s.id,
    nome: s.name,
    resumo,
    detalhe: detalhe || undefined,
    chips: [
      circuloRotulo(s.circle),
      s.school,
      tradicoes.map((t) => ROTULO_DA_TRADICAO[t as keyof typeof ROTULO_DA_TRADICAO]).join(" e "),
      `${s.cost} PM`,
      s.execution,
      s.range && `Alcance: ${s.range}`,
      s.duration && `Duração: ${s.duration}`,
      s.save && `${s.save.skill} ${s.save.effect}`,
    ].filter((c): c is string => !!c),
    livro: CORE_BOOK,
    facetas: { tradicao: tradicoes, circulo: [String(s.circle)], escola: [s.school] },
  };
}

// ─── Itens ──────────────────────────────────────────────────────

const ORDEM_DOS_ITENS: ItemCategory[] = ["weapon", "armor", "shield", "gear", "companion", "mount", "vehicle"];

function item(i: CreationItemDef): EntradaDoCompendio {
  const ehArma = i.category === "weapon";
  return {
    chave: i.name,
    nome: i.name,
    resumo: descricaoUtil(i.description),
    chips: [
      CATEGORY_LABEL[i.category],
      i.tier && i.tier !== "comum" ? TIER_META[i.tier].label : undefined,
      i.damage,
      ehArma ? `Crítico ${formatCritProfile(i)}` : undefined,
      i.defenseBonus ? `Defesa +${i.defenseBonus}` : undefined,
      i.armorPenalty ? `Penalidade −${Math.abs(i.armorPenalty)}` : undefined,
      i.price,
      i.weight ? `${i.weight} kg` : undefined,
    ].filter((c): c is string => !!c),
    livro: CORE_BOOK,
    facetas: { tipo: [i.category] },
  };
}

// ─── Poderes ────────────────────────────────────────────────────
// ALL_POWERS marca os poderes de origem como `granted`; os concedidos por
// divindade moram em GRANTED_POWERS. No compêndio viram "Origem" e
// "Divindade", que é como o jogador os procura.

type TipoDePoder = Exclude<PowerCategory, "granted"> | "origem" | "divindade";

const ROTULO_DO_PODER: Record<TipoDePoder, string> = {
  combat: "Combate",
  destiny: "Destino",
  magic: "Magia",
  tormenta: "Tormenta",
  race: "Raça",
  group: "Grupo",
  class: "Classe",
  origem: "Origem",
  divindade: "Divindade",
};

const DE_ORIGEM = new Set(ORIGIN_POWERS.map((p) => p.id));
const NOME_DO_DEUS = Object.fromEntries(DIVINDADES.map((d) => [d.id, d.nome]));

function nomeDaClasse(id: string): string | undefined {
  return CLASS_DEFS[id]?.name;
}

function poderes(): EntradaDoCompendio[] {
  const gerais = ALL_POWERS.map((p): EntradaDoCompendio => {
    const tipo: TipoDePoder = DE_ORIGEM.has(p.id) || p.category === "granted" ? "origem" : p.category;
    const classes = [...new Set((p.sourceClasses ?? []).map(nomeDaClasse).filter((n): n is string => !!n))];
    return {
      chave: `poder-${p.id}`,
      nome: p.name,
      resumo: descricaoUtil(p.description),
      chips: [ROTULO_DO_PODER[tipo], ...classes, p.activation === "active" ? "Ativo" : undefined, p.repeatable ? "Repetível" : undefined]
        .filter((c): c is string => !!c),
      livro: CORE_BOOK,
      facetas: { tipo: [tipo] },
    };
  });
  const concedidos = GRANTED_POWERS.map((p): EntradaDoCompendio => ({
    chave: `concedido-${p.id}`,
    nome: p.nome,
    resumo: descricaoUtil(p.description),
    chips: [ROTULO_DO_PODER.divindade, NOME_DO_DEUS[p.godId]].filter((c): c is string => !!c),
    livro: p.supplementSource ?? CORE_BOOK,
    facetas: { tipo: ["divindade"] },
  }));
  return [...gerais, ...concedidos];
}

// ─── Origens e divindades ───────────────────────────────────────

function origens(): EntradaDoCompendio[] {
  return ORIGINS.map((o) => ({
    chave: o.id,
    nome: o.name,
    resumo: descricaoUtil(o.description),
    chips: o.grantedItems.slice(0, 6),
    livro: o.supplementSource ?? CORE_BOOK,
    facetas: { livro: [o.supplementSource ?? CORE_BOOK] },
  }));
}

const ROTULO_DA_ENERGIA: Record<string, string> = {
  positiva: "Energia positiva",
  negativa: "Energia negativa",
  escolha: "Energia à escolha",
};

function divindades(): EntradaDoCompendio[] {
  return DIVINDADES.map((d) => {
    const temTexto = d.completeness !== "placeholder";
    const concedidos = d.poderesConcedidos
      .map((id) => GRANTED_POWER_BY_ID[id]?.nome)
      .filter((n): n is string => !!n);
    const devotos = d.devotos.classes.map(nomeDaClasse).filter((n): n is string => !!n);
    const detalhe = [
      temTexto && descricaoUtil(d.crencas) && `Crenças: ${d.crencas}`,
      temTexto && descricaoUtil(d.obrigacoes) && `Obrigações e restrições: ${d.obrigacoes}`,
      concedidos.length > 0 && `Poderes concedidos: ${concedidos.join(", ")}.`,
    ].filter(Boolean).join("\n\n");
    return {
      chave: d.id,
      nome: d.nome,
      resumo: devotos.length > 0 ? `Devotos: ${devotos.join(", ")}.` : undefined,
      detalhe: detalhe || undefined,
      chips: [d.dominio, ROTULO_DA_ENERGIA[d.canalizarEnergia] ?? d.canalizarEnergia, `Arma: ${d.armaPreferida}`],
      livro: CORE_BOOK,
      facetas: {},
    };
  });
}

// ─── Registro ───────────────────────────────────────────────────

function opcoesDeLivro(): { valor: string; rotulo: string }[] {
  const livros = [...new Set(ORIGINS.map((o) => o.supplementSource ?? CORE_BOOK))];
  return livros.map((l) => ({ valor: l, rotulo: l }));
}

export const CATEGORIAS: CategoriaDoCompendio[] = [
  {
    slug: "magias",
    titulo: "Magias",
    descricao: "O grimório completo, com círculo, escola, custo e aprimoramentos.",
    facetas: [
      { chave: "tradicao", rotulo: "Tradição", opcoes: [{ valor: "arcana", rotulo: "Arcana" }, { valor: "divina", rotulo: "Divina" }] },
      { chave: "circulo", rotulo: "Círculo", opcoes: [1, 2, 3, 4, 5].map((c) => ({ valor: String(c), rotulo: `${c}º` })) },
      { chave: "escola", rotulo: "Escola", opcoes: ALL_SCHOOLS.map((e) => ({ valor: e, rotulo: e })) },
    ],
    entradas: () => [...SPELLS].sort((a, b) => a.circle - b.circle || a.name.localeCompare(b.name, "pt-BR")).map(magia),
  },
  {
    slug: "itens",
    titulo: "Itens",
    descricao: "Armas, armaduras, equipamentos, companheiros, montarias e veículos.",
    facetas: [
      { chave: "tipo", rotulo: "Tipo", opcoes: ORDEM_DOS_ITENS.map((c) => ({ valor: c, rotulo: CATEGORY_LABEL[c] })) },
    ],
    entradas: () =>
      Object.values(CREATION_ITEMS)
        .sort((a, b) => ORDEM_DOS_ITENS.indexOf(a.category) - ORDEM_DOS_ITENS.indexOf(b.category) || a.name.localeCompare(b.name, "pt-BR"))
        .map(item),
  },
  {
    slug: "poderes",
    titulo: "Poderes",
    descricao: "Poderes gerais, de classe, de raça, de origem e os concedidos pelos deuses.",
    facetas: [
      {
        chave: "tipo",
        rotulo: "Tipo",
        opcoes: (Object.keys(ROTULO_DO_PODER) as TipoDePoder[]).map((t) => ({ valor: t, rotulo: ROTULO_DO_PODER[t] })),
      },
    ],
    entradas: () => poderes().sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
  },
  {
    slug: "origens",
    titulo: "Origens",
    descricao: "De onde seu herói veio — e os itens e poderes que isso traz.",
    facetas: [{ chave: "livro", rotulo: "Livro", opcoes: opcoesDeLivro() }],
    entradas: () => origens().sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
  },
  {
    slug: "divindades",
    titulo: "Divindades",
    descricao: "O Panteão de Arton: domínio, energia canalizada, arma preferida e poderes concedidos.",
    facetas: [],
    entradas: divindades,
  },
];

export function categoriaPorSlug(slug: string): CategoriaDoCompendio | undefined {
  return CATEGORIAS.find((c) => c.slug === slug);
}
