import Link from "next/link";
import { notFound } from "next/navigation";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { CampoDeBusca } from "@/components/compendio/CampoDeBusca";
import { CartaoDeEntrada } from "@/components/compendio/CartaoDeEntrada";
import { paginaLarga } from "@/components/ui/estilos";
import { CATEGORIAS, categoriaPorSlug, filtrar, paginar } from "@/lib/site/compendio";

export function generateStaticParams() {
  return CATEGORIAS.map((c) => ({ slug: c.slug }));
}

type Params = Promise<{ slug: string }>;
type Busca = Promise<Record<string, string | string[] | undefined>>;

const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params }: { params: Params }) {
  const c = categoriaPorSlug((await params).slug);
  return { title: c ? `${c.titulo} · Compêndio · T20 Tracker` : "Compêndio · T20 Tracker" };
}

export default async function CategoriaPage({ params, searchParams }: { params: Params; searchParams: Busca }) {
  const categoria = categoriaPorSlug((await params).slug);
  if (!categoria) notFound();

  const sp = await searchParams;
  const q = um(sp.q)?.trim() ?? "";
  // Só aceita valores que a faceta realmente oferece — o resto da URL é ignorado.
  const ativas: Record<string, string | undefined> = {};
  for (const f of categoria.facetas) {
    const v = um(sp[f.chave]);
    ativas[f.chave] = f.opcoes.some((o) => o.valor === v) ? v : undefined;
  }

  const todas = categoria.entradas();
  const achadas = filtrar(todas, { q, facetas: ativas });
  const { itens, pagina, totalDePaginas } = paginar(achadas, Number(um(sp.pagina)));

  const href = (mudar: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const estado = { q, ...ativas, ...mudar };
    for (const [k, v] of Object.entries(estado)) if (v) p.set(k, v);
    const qs = p.toString();
    return `/compendio/${categoria.slug}${qs ? `?${qs}` : ""}`;
  };

  const pill = (ativo: boolean) =>
    `rounded-full border px-3 py-1 font-sans text-xs font-semibold transition-colors ${
      ativo ? "border-brand bg-brand text-insetInk" : "border-line bg-surface text-inkSoft hover:border-inkSoft hover:text-ink"
    }`;

  return (
    <main className={paginaLarga}>
      <CabecalhoDePagina
        voltar={{ href: "/compendio", rotulo: "Compêndio" }}
        sobretitulo="Compêndio"
        titulo={categoria.titulo}
        descricao={categoria.descricao}
      />
      <CampoDeBusca action={`/compendio/${categoria.slug}`} q={q} placeholder={`Buscar em ${categoria.titulo.toLowerCase()}…`} escondidos={ativas} />

      {categoria.facetas.length > 0 && (
        <div className="mt-6 space-y-3">
          {categoria.facetas.map((f) => (
            <div key={f.chave} className="flex flex-wrap items-center gap-2">
              <span className="w-16 font-sans text-[11px] font-semibold uppercase tracking-wider text-inkSoft">{f.rotulo}</span>
              <Link href={href({ [f.chave]: undefined, pagina: undefined })} className={pill(!ativas[f.chave])}>Todos</Link>
              {f.opcoes.map((o) => (
                <Link key={o.valor} href={href({ [f.chave]: o.valor, pagina: undefined })} className={pill(ativas[f.chave] === o.valor)}>
                  {o.rotulo}
                </Link>
              ))}
            </div>
          ))}
        </div>
      )}

      <p className="mt-8 font-sans text-xs text-inkSoft" aria-live="polite">
        {achadas.length === todas.length ? `${todas.length} entradas` : `${achadas.length} de ${todas.length} entradas`}
      </p>

      {itens.length === 0 ? (
        <p className="mt-6 font-sans text-sm text-inkSoft">Nenhuma entrada com esses filtros.</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {itens.map((e) => <CartaoDeEntrada key={e.chave} entrada={e} />)}
        </div>
      )}

      {totalDePaginas > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-3 font-sans text-sm" aria-label="Paginação">
          {pagina > 1 && <Link href={href({ pagina: String(pagina - 1) })} className={pill(false)}>← Anterior</Link>}
          <span className="text-inkSoft">Página {pagina} de {totalDePaginas}</span>
          {pagina < totalDePaginas && <Link href={href({ pagina: String(pagina + 1) })} className={pill(false)}>Próxima →</Link>}
        </nav>
      )}
    </main>
  );
}
