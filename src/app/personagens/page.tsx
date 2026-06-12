// ============================================================
// BIBLIOTECA DE PERSONAGENS — lista as fichas salvas do usuário
// ============================================================
// Server component: sessão via Supabase; dados via Prisma (mesma
// query do GET /api/characters). Sem ação de "abrir" — hidratar o
// builder a partir do banco é fatia futura (declarado no spec).

import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic"; // sempre por usuário — nunca pré-renderizar

export default async function PersonagensPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/personagens");

  const characters = await prisma.character.findMany({
    where: { userId: user.id },
    include: { race: true, classes: { include: { class: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Jogar Agora</p>
          <h1 className="font-serif text-3xl font-bold text-ink">Meus Personagens</h1>
        </div>
        <Link
          href="/personagens/criar"
          className="rounded-full bg-brand px-5 py-2.5 font-sans text-sm font-bold text-surface transition-colors hover:bg-brandDark"
        >
          + Criar personagem
        </Link>
      </div>

      {characters.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
          <p className="text-4xl" aria-hidden>🛡️</p>
          <h2 className="mt-3 font-serif text-xl font-bold text-ink">Nenhum herói ainda</h2>
          <p className="mt-1 font-sans text-sm text-inkSoft">Forje o primeiro — Arton não vai se salvar sozinha.</p>
          <Link
            href="/personagens/criar"
            className="mt-5 inline-block rounded-full bg-brand px-5 py-2.5 font-sans text-sm font-bold text-surface hover:bg-brandDark"
          >
            Criar meu primeiro personagem
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {characters.map((c) => {
            const cls = c.classes[0];
            return (
              <div key={c.id} className="rounded-2xl border border-line bg-surface p-5">
                <h2 className="font-serif text-lg font-bold text-ink">{c.name}</h2>
                <p className="mt-1 font-sans text-sm text-inkSoft">
                  {c.race.name} · {cls ? `${cls.class.name} ${cls.classLevel}` : `Nível ${c.level}`}
                </p>
                <p className="mt-3 font-sans text-[11px] text-inkSoft">
                  Criado em {new Intl.DateTimeFormat("pt-BR").format(c.createdAt)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
