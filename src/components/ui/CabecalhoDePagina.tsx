// Cabeçalho padrão de página: o mesmo da landing (sobretítulo em vermelho,
// título na fonte da marca, descrição curta). Ações ficam à direita no
// desktop e descem pra baixo do texto no celular.

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function CabecalhoDePagina({
  sobretitulo,
  titulo,
  descricao,
  acoes,
  voltar,
}: {
  sobretitulo?: React.ReactNode;
  titulo: React.ReactNode;
  descricao?: React.ReactNode;
  acoes?: React.ReactNode;
  voltar?: { href: string; rotulo: string };
}) {
  return (
    <header className="mb-8 md:mb-10">
      {voltar && (
        <Link
          href={voltar.href}
          className="mb-5 inline-flex items-center gap-1.5 font-sans text-sm text-inkSoft transition-colors hover:text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          {voltar.rotulo}
        </Link>
      )}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {sobretitulo && (
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
              {sobretitulo}
            </p>
          )}
          <h1 className="mt-2 text-balance font-serif text-3xl font-bold leading-tight text-ink md:text-4xl">
            {titulo}
          </h1>
          {descricao && (
            <p className="mt-3 max-w-xl font-sans text-sm leading-relaxed text-inkSoft md:text-base">
              {descricao}
            </p>
          )}
        </div>
        {acoes && <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div>}
      </div>
    </header>
  );
}
