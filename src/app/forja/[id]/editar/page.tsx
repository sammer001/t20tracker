// ============================================================
// EDITAR CONTEÚDO DA FORJA — só o dono
// ============================================================

import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EditorDaForja } from "@/components/forja/EditorDaForja";
import { carregarMeuConteudo, heroisParaPrevia } from "@/lib/forja/servidor";
import { rascunhoDaLinha } from "@/lib/forja/rascunho";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { paginaLarga } from "@/components/ui/estilos";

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
    <main className={paginaLarga}>
      <CabecalhoDePagina
        voltar={{ href: "/forja/minha", rotulo: "Minha Forja" }}
        sobretitulo={`${conteudo.kind === "poder" ? "Poder" : "Item"} · versão ${conteudo.version}`}
        titulo={conteudo.name}
      />
      <EditorDaForja id={conteudo.id} userId={user.id} inicial={rascunhoDaLinha(conteudo)} herois={herois} />
    </main>
  );
}
