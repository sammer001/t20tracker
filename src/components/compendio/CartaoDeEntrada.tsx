import type { EntradaDoCompendio } from "@/lib/site/compendio";

export function CartaoDeEntrada({ entrada }: { entrada: EntradaDoCompendio }) {
  return (
    <article id={entrada.chave} className="flex flex-col rounded-2xl border border-line bg-surface p-5">
      <h3 className="font-serif text-lg font-bold text-ink">{entrada.nome}</h3>
      {entrada.chips.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {entrada.chips.map((chip) => (
            <span key={chip} className="rounded-full border border-line bg-surface2 px-2.5 py-1 font-sans text-[11px] font-semibold text-inkSoft">
              {chip}
            </span>
          ))}
        </div>
      )}
      {entrada.resumo && <p className="mt-3 font-sans text-sm leading-relaxed text-inkSoft">{entrada.resumo}</p>}
      {entrada.detalhe && (
        <details className="group mt-3">
          <summary className="cursor-pointer font-sans text-xs font-semibold text-brand marker:content-none">
            <span className="group-open:hidden">Ver detalhes</span>
            <span className="hidden group-open:inline">Ocultar detalhes</span>
          </summary>
          <p className="mt-2 whitespace-pre-line font-sans text-sm leading-relaxed text-inkSoft">{entrada.detalhe}</p>
        </details>
      )}
      {entrada.livro !== "Livro Básico" && (
        <p className="mt-auto pt-3 font-sans text-[11px] uppercase tracking-wider text-inkSoft">{entrada.livro}</p>
      )}
    </article>
  );
}
