// ============================================================
// FORJA — leitura no servidor (páginas)
// ============================================================
// As páginas da Forja são Server Components: a lista e o conteúdo a editar
// chegam prontos no HTML. A leitura usa o client do Supabase COM a sessão de
// quem pede — a RLS de homebrew_content continua sendo o gate, e o filtro por
// dono aqui é só o recorte de "minhas criações" (a RLS também mostraria o que
// foi proposto nas mesas de que participo).

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { TipoDaForja } from "./rascunho";

export interface ConteudoDaForja {
  id: string;
  kind: TipoDaForja;
  name: string;
  description: string;
  payload: unknown;
  version: number;
  updated_at: string;
}

const COLUNAS = "id, kind, name, description, payload, version, updated_at";

export async function listarMinhaForja(userId: string): Promise<ConteudoDaForja[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("homebrew_content")
    .select(COLUNAS)
    .eq("owner_id", userId)
    .in("kind", ["poder", "item"])
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as ConteudoDaForja[];
}

/** null = não existe ou não é de quem pediu (mesma resposta, de propósito). */
export async function carregarMeuConteudo(id: string, userId: string): Promise<ConteudoDaForja | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("homebrew_content")
    .select(COLUNAS)
    .eq("id", id)
    .eq("owner_id", userId)
    .in("kind", ["poder", "item"])
    .maybeSingle();
  if (error) throw error;
  return (data as ConteudoDaForja | null) ?? null;
}

/** Heróis do usuário para o seletor da prévia (só o que o seletor mostra). */
export async function heroisParaPrevia(userId: string): Promise<{ id: string; name: string; level: number }[]> {
  return prisma.character.findMany({
    where: { userId },
    select: { id: true, name: true, level: true },
    orderBy: { updatedAt: "desc" },
  });
}

export interface MinhaMesa {
  id: string;
  name: string;
  ativa: boolean;
}

export interface SituacaoNaMesa {
  mesaId: string;
  homebrewId: string;
  status: "proposto" | "aprovado" | "recusado";
}

/**
 * Minhas mesas e a situação das minhas criações em cada uma. A RLS de
 * `mesas` e de `mesa_homebrew` já recorta para as mesas de que participo.
 */
export async function minhasMesasNaForja(homebrewIds: string[]): Promise<{ mesas: MinhaMesa[]; situacoes: SituacaoNaMesa[] }> {
  const supabase = await createSupabaseServerClient();
  const { data: mesas, error: e1 } = await supabase.from("mesas").select("id, name, status").order("created_at", { ascending: false });
  if (e1) throw e1;
  let situacoes: SituacaoNaMesa[] = [];
  if (homebrewIds.length) {
    const { data, error } = await supabase.from("mesa_homebrew").select("mesa_id, homebrew_id, status").in("homebrew_id", homebrewIds);
    if (error) throw error;
    situacoes = (data ?? []).map((r) => ({ mesaId: r.mesa_id, homebrewId: r.homebrew_id, status: r.status }));
  }
  return {
    mesas: (mesas ?? []).map((m) => ({ id: m.id, name: m.name, ativa: m.status === "active" })),
    situacoes,
  };
}
