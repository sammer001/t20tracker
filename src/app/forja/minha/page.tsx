// ============================================================
// MINHA FORJA — as criações do usuário
// ============================================================

import Link from "next/link";
import { redirect } from "next/navigation";
import { Package, Sparkles, Sword } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { listarMinhaForja, minhasMesasNaForja, type MinhaMesa, type SituacaoNaMesa } from "@/lib/forja/servidor";
import { ApagarDaForja } from "@/components/forja/ApagarDaForja";
import { ProporNaMesa } from "@/components/forja/ProporNaMesa";
import { registrarFalha } from "@/lib/log";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { avisoDeErro, botaoPrimario, pagina, vazio } from "@/components/ui/estilos";

export const dynamic = "force-dynamic";

function quantosEfeitos(payload: unknown): number {
  const grants = (payload as { grants?: unknown } | null)?.grants;
  return Array.isArray(grants) ? grants.length : 0;
}

export default async function MinhaForjaPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/forja/minha");

  let criacoes: Awaited<ReturnType<typeof listarMinhaForja>> | null = null;
  try {
    criacoes = await listarMinhaForja(user.id);
  } catch (e) {
    registrarFalha("forja: listar", e);
  }
  // As mesas são acessórias aqui: se a leitura falhar, a lista continua, só
  // sem os chips de situação e sem o "propor".
  let mesas: MinhaMesa[] = [];
  let situacoes: SituacaoNaMesa[] = [];
  if (criacoes?.length) {
    try {
      ({ mesas, situacoes } = await minhasMesasNaForja(criacoes.map((c) => c.id)));
    } catch (e) {
      registrarFalha("forja: mesas", e);
    }
  }
  const nomeDaMesa = new Map(mesas.map((m) => [m.id, m.name]));
  const ROTULO_DA_SITUACAO = { proposto: "esperando o mestre", aprovado: "aprovado", recusado: "recusado" } as const;

  return (
    <main className={pagina}>
      <CabecalhoDePagina
        sobretitulo="Comunidade · Forja"
        titulo="Minha Forja"
        descricao="Poderes e itens que você criou. Eles aparecem pra escolher na ficha dos seus heróis."
        acoes={
          <Link href="/forja/criar" className={botaoPrimario}>
            + Forjar conteúdo
          </Link>
        }
      />

      {criacoes === null ? (
        <p role="alert" className={avisoDeErro}>
          Não deu pra carregar suas criações. Recarregue a página para tentar de novo.
        </p>
      ) : criacoes.length === 0 ? (
        <div className={vazio}>
          <Package className="mx-auto h-10 w-10 text-inkSoft" strokeWidth={1.5} aria-hidden />
          <h2 className="mt-3 font-serif text-xl font-bold text-ink">Nada forjado ainda</h2>
          <p className="mt-1 font-sans text-sm text-inkSoft">Um poder que o mestre inventou, o item mágico da campanha — comece por aí.</p>
          <Link
            href="/forja/criar"
            className={`mt-5 ${botaoPrimario}`}
          >
            Forjar o primeiro
          </Link>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {criacoes.map((c) => {
            const Icon = c.kind === "poder" ? Sparkles : Sword;
            const efeitos = quantosEfeitos(c.payload);
            const doConteudo = situacoes.filter((x) => x.homebrewId === c.id);
            // Propor de novo só onde ainda não está, ou onde foi recusado;
            // mesa arquivada não recebe conteúdo.
            const mesasParaPropor = mesas.filter(
              (m) => m.ativa && !doConteudo.some((x) => x.mesaId === m.id && x.status !== "recusado")
            );
            return (
              <li key={c.id} className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand">
                <Icon className="mt-1 h-5 w-5 shrink-0 text-brand" strokeWidth={1.5} aria-hidden />
                <div className="min-w-0 flex-1">
                  <Link href={`/forja/${c.id}/editar`} className="block">
                    <span className="block truncate font-serif text-lg font-bold text-ink">{c.name}</span>
                    <span className="block text-xs text-inkSoft">
                      {c.kind === "poder" ? "Poder" : "Item"} · {efeitos} efeito{efeitos === 1 ? "" : "s"} · versão {c.version}
                    </span>
                    {c.description && <span className="mt-1 line-clamp-2 block text-sm text-inkSoft">{c.description}</span>}
                  </Link>
                  {doConteudo.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {doConteudo.map((s) => (
                        <li key={s.mesaId}>
                          <Link
                            href={`/mesas/${s.mesaId}/forja`}
                            className={`rounded-full border px-2 py-0.5 text-[11px] ${s.status === "aprovado" ? "border-ok/40 text-ok" : s.status === "recusado" ? "border-alert2/40 text-alert2" : "border-alert1/40 text-alert1"}`}
                          >
                            {nomeDaMesa.get(s.mesaId) ?? "mesa"}: {ROTULO_DA_SITUACAO[s.status]}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <ProporNaMesa homebrewId={c.id} mesas={mesasParaPropor} />
                </div>
                <ApagarDaForja id={c.id} nome={c.name} />
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
