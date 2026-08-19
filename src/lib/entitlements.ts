import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Conteúdo core: visível para todo mundo, inclusive visitante deslogado. */
export const CORE_BOOK = "Livro Básico";

/**
 * Livros que o usuário atual pode ver, para usar como
 * `where: { supplementSource: { in: await entitledBooks() } }`.
 *
 * Este É o gate — Prisma conecta com role BYPASSRLS, então as policies em
 * races/classes não o alcançam. Toda query de catálogo precisa deste filtro.
 * Visitante deslogado recebe só o core.
 */
export async function entitledBooks(): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [CORE_BOOK];

  // RLS já restringe a linhas do próprio usuário — sem .eq() redundante.
  const { data } = await supabase.from("user_entitlements").select("book");
  return [CORE_BOOK, ...(data ?? []).map((e) => e.book as string)];
}
