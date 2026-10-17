// Grade de consulta das páginas de Regras (raças e classes), agrupada por
// livro. Era um carrossel: com 29 classes, comparar duas exigia clicar seta
// até achar, e as bolinhas não diziam onde se estava. Grade deixa ver tudo.

import { porLivro, type CatalogCard } from "@/lib/site/catalogCards";

export function Catalogo({ cards }: { cards: CatalogCard[] }) {
  const grupos = porLivro(cards);
  return (
    <div className="space-y-12">
      {grupos.map(({ livro, cards }) => (
        <section key={livro} aria-labelledby={`livro-${livro}`}>
          <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-line pb-2">
            <h2 id={`livro-${livro}`} className="font-serif text-xl font-bold text-ink">
              {livro}
            </h2>
            <span className="font-sans text-xs text-inkSoft">{cards.length}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <CartaoDeCatalogo key={card.name} card={card} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function CartaoDeCatalogo({ card }: { card: CatalogCard }) {
  const chips = [...card.chips, ...card.stats];
  return (
    <article className="flex flex-col rounded-2xl border border-line bg-surface p-5">
      <h3 className="font-serif text-lg font-bold text-ink">{card.name}</h3>
      <p className="mt-2 font-sans text-sm leading-relaxed text-inkSoft">{card.description}</p>
      {chips.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <span
              key={chip}
              className="rounded-full border border-line bg-surface2 px-2.5 py-1 font-sans text-[11px] font-semibold text-inkSoft"
            >
              {chip}
            </span>
          ))}
        </div>
      )}
      {card.skills.length > 0 && (
        <p className="mt-auto pt-4 font-sans text-xs leading-relaxed text-inkSoft">
          <span className="font-semibold text-ink">Perícias: </span>
          {card.skills.join(", ")}
        </p>
      )}
    </article>
  );
}
