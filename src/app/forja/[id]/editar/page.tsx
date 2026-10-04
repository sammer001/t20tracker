// ============================================================
// EDITAR CONTEÚDO DA FORJA — só o dono
// ============================================================

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EditorDaForja } from "@/components/forja/EditorDaForja";
import { carregarMeuConteudo, heroisParaPrevia } from "@/lib/forja/servidor";
import { rascunhoDaLinha } from "@/lib/forja/rascunho";

export const dynamic = "force-dynamic";

export default async function EditarNaForjaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/forja/${id}/editar`);

  // Não é meu ou não existe: a mesma resposta, sem dizer qual dos dois.
  const conteudo = await carregarMeuConteudo(id, user.id);
  if (!conteudo) notFound();

  const herois = await heroisParaPrevia(user.id);
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
        <Link href="/forja/minha" className="hover:underline">Minha Forja</Link> · {conteudo.kind === "poder" ? "Poder" : "Item"} · versão {conteudo.version}
      </p>
      <h1 className="mb-6 font-serif text-3xl font-bold text-ink">{conteudo.name}</h1>
      <EditorDaForja id={conteudo.id} userId={user.id} inicial={rascunhoDaLinha(conteudo)} herois={herois} />
    </main>
  );
}
