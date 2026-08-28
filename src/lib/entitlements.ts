import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CORE_BOOK } from "@/lib/constants/books";

/** Conteúdo core: visível para todo mundo, inclusive visitante deslogado. */
export { CORE_BOOK };

// ponytail: Heróis de Arton ainda está em dev — liberado pra todo mundo até
// o conteúdo (raças/origens/classes) estar completo e a compra existir de
// verdade. Tirar daqui quando o suplemento for lançado (ver PROBLEMS.md).
const DEV_UNLOCKED_BOOKS = ["Heróis de Arton", "Deuses de Arton"];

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
  if (!user) return [CORE_BOOK, ...DEV_UNLOCKED_BOOKS];

  // RLS já restringe a linhas do próprio usuário — sem .eq() redundante.
  const { data } = await supabase.from("user_entitlements").select("book");
  return [CORE_BOOK, ...DEV_UNLOCKED_BOOKS, ...(data ?? []).map((e) => e.book as string)];
}
