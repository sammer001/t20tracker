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
