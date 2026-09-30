// ============================================================
// FORJA — o formato do conteúdo homebrew e a leitura dele
// ============================================================
// Spec: docs/superpowers/specs/2026-09-30-forja-fase-1-design.md
//
// O banco (homebrew_content.payload) só limita tamanho; a FORMA é garantida
// aqui, e em dois momentos — o mesmo acordo de engine/grantSchema.ts:
//
//   • ao GRAVAR (editor): `problemas` não vazio = não salva;
//   • ao LER (lista da Forja, cópia na ficha): o que é válido segue, o que não
//     é cai fora e vira aviso. Um poder com um efeito quebrado entrega os que
//     funcionam — a ficha não pode deixar de abrir por causa de homebrew.
//
// A leitura devolve um `Power`/`CreationItemDef` pronto para o motor: a Forja
// não tem formato próprio de efeito, usa o mesmo contrato do livro.

import { z } from "zod";
import { validarGrants, descreverProblema } from "../engine/grantSchema";
import { CREATION_ITEMS, type CreationItemDef } from "../constants/items";
import { TRAIT_BY_ID } from "../constants/itemTraits";
import type { Power, PowerCategory } from "../../types/powers";
import type { Grant } from "../../types/grants";

// ─── Identidade ─────────────────────────────────────────────────

/**
 * Poderes da Forja ganham id `forja:<uuid>`. Não colide com id do livro, e
 * quem lê um `abilityId` sabe de onde ele veio sem consultar nada.
 */
export const PREFIXO_FORJA = "forja:";

export function idDoPoderDaForja(homebrewId: string): string {
  return `${PREFIXO_FORJA}${homebrewId}`;
}

export function ehDaForja(id: string): boolean {
  return id.startsWith(PREFIXO_FORJA);
}

// ─── Limites ────────────────────────────────────────────────────
// Espelham os checks da migração 20260930120000_forja.sql: o editor avisa
// antes de o banco recusar.

export const NOME_MAX = 80;
export const DESCRICAO_MAX = 4000;
const EFEITOS_MAX = 30;
const PRE_REQUISITOS_MAX = 10;

// ─── Peças ──────────────────────────────────────────────────────

const attr = z.enum(["str", "dex", "con", "int", "wis", "cha"]);
const texto = (max: number) => z.string().trim().min(1, "não pode ser vazio").max(max);

// Categorias que o editor oferece. "class" fica de fora (poder de classe
// homebrew é a fase de classes), e "race"/"group" pedem regras que o editor
// da fase 1 não expõe.
export const CATEGORIAS_DE_PODER = ["combat", "destiny", "magic", "tormenta", "granted"] as const satisfies readonly PowerCategory[];

// Pré-requisito: o subconjunto que o editor sabe montar. Na fase 1 eles só
// APARECEM no card (os Extras não travam por pré-requisito), mas já nascem no
// formato do livro para valerem quando o poder entrar nas escolhas normais.
const PreRequisitoSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("attribute"), attr, min: z.number().int().min(-5).max(10), max: z.number().int().min(-5).max(10).optional() }),
  z.object({ type: z.literal("level"), min: z.number().int().min(1).max(20) }),
  z.object({ type: z.literal("skill"), skillId: texto(40) }),
  z.object({ type: z.literal("power"), powerId: texto(80) }),
  z.object({ type: z.literal("proficiency"), proficiencyId: texto(40) }),
  z.object({ type: z.literal("spellcasting") }),
]);

// Efeitos entram crus: quem valida é `validarGrants`, que separa os bons dos
// ruins em vez de recusar a lista inteira.
const efeitos = z.array(z.unknown()).max(EFEITOS_MAX, `no máximo ${EFEITOS_MAX} efeitos`).default([]);

// ─── Poder ──────────────────────────────────────────────────────

export const PoderPayloadSchema = z.object({
  category: z.enum(CATEGORIAS_DE_PODER),
  prerequisites: z.array(PreRequisitoSchema).max(PRE_REQUISITOS_MAX).default([]),
  grants: efeitos,
  activation: z.literal("active").optional(),
  repeatable: z.boolean().optional(),
});

export type PoderPayload = z.infer<typeof PoderPayloadSchema>;

// ─── Item ───────────────────────────────────────────────────────

// Companheiro, montaria e veículo têm regras próprias (capacidade de carga,
// slots dedicados) que o editor da fase 1 não cobre.
export const CATEGORIAS_DE_ITEM = ["weapon", "armor", "shield", "gear"] as const;

const SLOTS = [
  "head", "body", "mainHand", "offHand", "rangedWeapon",
  "colar", "anel1", "anel2", "feet", "none",
] as const;

export const ItemPayloadSchema = z.object({
  category: z.enum(CATEGORIAS_DE_ITEM),
  equipSlot: z.enum(SLOTS),
  weight: z.number().finite().min(0).max(1000).default(0),
  price: z.string().trim().max(30).default(""),
  spaces: z.number().finite().min(0).max(50).optional(),
  // Arma
  damage: z.string().trim().max(30).optional(),
  critMargin: z.number().int().min(2).max(20).optional(),
  critMultiplier: z.number().int().min(2).max(6).optional(),
  weaponCategory: z.enum(["simples", "marcial", "exotica", "fogo"]).optional(),
  // Armadura / escudo
  defenseBonus: z.number().int().min(0).max(30).optional(),
  armorPenalty: z.number().int().min(0).max(20).optional(),
  armorCategory: z.enum(["leve", "pesada", "escudo"]).optional(),
  // Comum
  traits: z.array(z.string()).max(12).optional(),
  tier: z.enum(["comum", "incomum", "raro", "lendário", "mítico"]).optional(),
  grants: efeitos,
});

export type ItemPayload = z.infer<typeof ItemPayloadSchema>;

// ─── Nome de item ───────────────────────────────────────────────

const semAcento = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

const NOMES_DO_CATALOGO = new Set(Object.keys(CREATION_ITEMS).map(semAcento));

/**
 * O catálogo de itens é indexado por NOME, e a reidratação da ficha dá
 * preferência ao livro (creationState.ts::resolveRef). Um item homebrew
 * chamado "Adaga" viraria a Adaga do livro no próximo carregamento — por isso
 * o nome não pode repetir um do catálogo, nem com outra acentuação.
 */
export function nomeDeItemLivre(nome: string): boolean {
  return !NOMES_DO_CATALOGO.has(semAcento(nome));
}

// ─── Leitura ────────────────────────────────────────────────────

/** Uma linha de homebrew_content, como chega do banco. */
export interface LinhaDaForja {
  id: string;
  name: string;
  description: string | null;
  payload: unknown;
}

export interface LeituraDaForja<T> {
  /** Null quando nem o esqueleto é aproveitável (nome, categoria, slot…). */
  valor: T | null;
  /** Tudo que foi recusado ou descartado, em texto para o editor e o log. */
  problemas: string[];
}

function mensagensDoZod(e: z.ZodError): string[] {
  return e.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message));
}

function lerCabecalho(linha: LinhaDaForja, problemas: string[]): { name: string; description: string } | null {
  const nome = texto(NOME_MAX).safeParse(linha.name);
  if (!nome.success) {
    problemas.push(...mensagensDoZod(nome.error).map((m) => `nome: ${m}`));
    return null;
  }
  const descricao = z.string().max(DESCRICAO_MAX).safeParse(linha.description ?? "");
  if (!descricao.success) problemas.push(`descrição: no máximo ${DESCRICAO_MAX} caracteres`);
  return { name: nome.data, description: descricao.success ? descricao.data : "" };
}

// Efeitos: fica o que o motor entende; o resto vira problema com caminho.
function lerEfeitos(crus: unknown[], problemas: string[]): Grant[] {
  const { validos, problemas: dos } = validarGrants(crus);
  problemas.push(...dos.map((p) => `efeitos: ${descreverProblema(p)}`));
  return validos;
}

export function lerPoderDaForja(linha: LinhaDaForja): LeituraDaForja<Power> {
  const problemas: string[] = [];
  const cabecalho = lerCabecalho(linha, problemas);
  const payload = PoderPayloadSchema.safeParse(linha.payload);
  if (!payload.success) problemas.push(...mensagensDoZod(payload.error));
  if (!cabecalho || !payload.success) return { valor: null, problemas };

  const p = payload.data;
  const poder: Power = {
    id: idDoPoderDaForja(linha.id),
    name: cabecalho.name,
    description: cabecalho.description,
    category: p.category,
    prerequisites: p.prerequisites,
    grants: lerEfeitos(p.grants, problemas),
    ...(p.activation ? { activation: p.activation } : {}),
    ...(p.repeatable ? { repeatable: true } : {}),
  };
  return { valor: poder, problemas };
}

export function lerItemDaForja(linha: LinhaDaForja): LeituraDaForja<CreationItemDef> {
  const problemas: string[] = [];
  const cabecalho = lerCabecalho(linha, problemas);
  if (cabecalho && !nomeDeItemLivre(cabecalho.name)) {
    problemas.push(`nome: "${cabecalho.name}" já existe no catálogo do livro`);
  }
  const payload = ItemPayloadSchema.safeParse(linha.payload);
  if (!payload.success) problemas.push(...mensagensDoZod(payload.error));
  if (!cabecalho || !payload.success) return { valor: null, problemas };

  const { grants, traits, ...resto } = payload.data;
  const conhecidas = (traits ?? []).filter((t) => {
    if (TRAIT_BY_ID[t]) return true;
    problemas.push(`característica desconhecida: "${t}"`);
    return false;
  });
  const item: CreationItemDef = {
    ...resto,
    name: cabecalho.name,
    description: cabecalho.description,
    ...(conhecidas.length ? { traits: conhecidas } : {}),
    grants: lerEfeitos(grants, problemas),
  };
  return { valor: item, problemas };
}
