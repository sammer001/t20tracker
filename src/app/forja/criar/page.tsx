// ============================================================
// FORJAR CONTEÚDO — escolha do tipo e editor
// ============================================================
// Sem ?tipo: a escolha (poder, item; raça/classe/origem vêm nas próximas
// fases). Com ?tipo=poder|item: o editor com um rascunho vazio. A URL guarda
// o tipo para "voltar" do navegador levar de volta à escolha.

import Link from "next/link";
import { redirect } from "next/navigation";
import { Sparkles, Sword, Users, Shield, Compass } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EditorDaForja } from "@/components/forja/EditorDaForja";
import { heroisParaPrevia } from "@/lib/forja/servidor";
import { rascunhoVazio } from "@/lib/forja/rascunho";

export const dynamic = "force-dynamic";

const TIPOS = [
  { tipo: "poder", titulo: "Poder", Icon: Sparkles, descricao: "Um poder de combate, destino, magia ou Tormenta — ou o que o mestre inventou para a campanha." },
  { tipo: "item", titulo: "Item", Icon: Sword, descricao: "Arma, armadura, escudo ou equipamento, com os efeitos que ele dá enquanto equipado." },
] as const;

const EM_BREVE = [
  { titulo: "Raça", Icon: Users },
  { titulo: "Classe", Icon: Shield },
  { titulo: "Origem", Icon: Compass },
];

export default async function ForjarConteudoPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/forja/criar");

  if (tipo === "poder" || tipo === "item") {
    const herois = await heroisParaPrevia(user.id);
    return (
      <main className="mx-auto min-h-screen max-w-6xl px-4 py-10">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
          <Link href="/forja/criar" className="hover:underline">Forjar conteúdo</Link> · {tipo === "poder" ? "Poder" : "Item"}
        </p>
        <h1 className="mb-6 font-serif text-3xl font-bold text-ink">{tipo === "poder" ? "Novo poder" : "Novo item"}</h1>
        <EditorDaForja userId={user.id} inicial={rascunhoVazio(tipo)} herois={herois} />
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-10">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Comunidade · Forja</p>
      <h1 className="font-serif text-3xl font-bold text-ink">Forjar conteúdo</h1>
      <p className="mt-2 max-w-2xl font-sans text-sm text-inkSoft">
        O editor usa o mesmo motor de regras da ficha: você descreve a ideia, e a prévia mostra o que ela muda num herói de
        verdade antes de salvar.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {TIPOS.map(({ tipo: t, titulo, Icon, descricao }) => (
          <Link
            key={t}
            href={`/forja/criar?tipo=${t}`}
            className="group flex flex-col gap-2 rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-brand"
          >
            <Icon className="h-7 w-7 text-brand" strokeWidth={1.5} aria-hidden />
            <span className="font-serif text-xl font-bold text-ink group-hover:text-brand">{titulo}</span>
            <span className="font-sans text-sm text-inkSoft">{descricao}</span>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {EM_BREVE.map(({ titulo, Icon }) => (
          <div key={titulo} className="flex items-center gap-3 rounded-2xl border border-dashed border-line p-4 text-inkSoft">
            <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            <span className="font-sans text-sm font-semibold">{titulo}</span>
            <span className="ml-auto rounded-full border border-line bg-surface2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest">Em breve</span>
          </div>
        ))}
      </div>

      <p className="mt-8 text-sm">
        <Link href="/forja/minha" className="font-medium text-brand hover:underline">Ver minhas criações →</Link>
      </p>
    </main>
  );
}
