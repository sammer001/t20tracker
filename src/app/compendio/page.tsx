import Link from "next/link";
import { Dna, Shield, Sparkles, Backpack, Zap, Compass, Church, type LucideIcon } from "lucide-react";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { CampoDeBusca } from "@/components/compendio/CampoDeBusca";
import { CartaoDeEntrada } from "@/components/compendio/CartaoDeEntrada";
import { pagina } from "@/components/ui/estilos";
import { CATEGORIAS, filtrar } from "@/lib/site/compendio";
import { CLASS_DEFS } from "@/lib/data/classes";

export const metadata = { title: "Compêndio · T20 Tracker" };

const ICONE: Record<string, LucideIcon> = {
  magias: Sparkles, itens: Backpack, poderes: Zap, origens: Compass, divindades: Church,
};

const POR_CATEGORIA_NA_BUSCA = 6;

export default async function CompendioPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const termo = q.trim();

  // Raças vêm do banco (e dependem dos livros do usuário) — por isso a página
  // delas segue em /regras/racas e o compêndio só aponta para lá.
  const atalhos = [
    { href: "/regras/classes", titulo: "Classes", Icon: Shield, contagem: Object.keys(CLASS_DEFS).length },
    { href: "/regras/racas", titulo: "Raças", Icon: Dna, contagem: null },
  ];

  const resultados = termo
    ? CATEGORIAS.map((c) => ({ categoria: c, achadas: filtrar(c.entradas(), { q: termo }) })).filter((r) => r.achadas.length > 0)
    : [];

  return (
    <main className={pagina}>
      <CabecalhoDePagina
        sobretitulo="Compêndio · Tormenta20"
        titulo="Tudo o que a ficha conhece, num só lugar"
        descricao="Magias, itens, poderes, origens e divindades — os mesmos dados que o motor usa para derivar a sua ficha."
      />
      <CampoDeBusca action="/compendio" q={termo} placeholder="Buscar em todo o compêndio… (ex.: Bola de Fogo, Espada Longa)" />

      {termo ? (
        <section className="mt-10" aria-live="polite">
          {resultados.length === 0 ? (
            <p className="font-sans text-sm text-inkSoft">Nada encontrado para “{termo}”.</p>
          ) : (
            <div className="space-y-10">
              {resultados.map(({ categoria, achadas }) => (
                <div key={categoria.slug}>
                  <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-line pb-2">
                    <h2 className="font-serif text-xl font-bold text-ink">{categoria.titulo}</h2>
                    <Link href={`/compendio/${categoria.slug}?q=${encodeURIComponent(termo)}`} className="font-sans text-xs font-semibold text-brand">
                      Ver {achadas.length} {achadas.length === 1 ? "resultado" : "resultados"} →
                    </Link>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {achadas.slice(0, POR_CATEGORIA_NA_BUSCA).map((e) => <CartaoDeEntrada key={e.chave} entrada={e} />)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="mt-10">
          <p className="mb-4 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Navegar por categoria</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {CATEGORIAS.map((c) => {
              const Icon = ICONE[c.slug] ?? Sparkles;
              return (
                <Link key={c.slug} href={`/compendio/${c.slug}`} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-5 text-center transition-colors hover:border-brand/50">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas"><Icon className="h-5 w-5 text-brand" strokeWidth={1.5} aria-hidden /></span>
                  <span className="font-sans text-sm font-bold text-ink">{c.titulo}</span>
                  <span className="font-sans text-xs text-inkSoft">{c.entradas().length} entradas</span>
                </Link>
              );
            })}
            {atalhos.map(({ href, titulo, Icon, contagem }) => (
              <Link key={href} href={href} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-5 text-center transition-colors hover:border-brand/50">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas"><Icon className="h-5 w-5 text-brand" strokeWidth={1.5} aria-hidden /></span>
                <span className="font-sans text-sm font-bold text-ink">{titulo}</span>
                <span className="font-sans text-xs text-inkSoft">{contagem !== null ? `${contagem} entradas` : "Ver catálogo"}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
