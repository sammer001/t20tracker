"use client";

// Seção 2 da spec: a bancada do mestre.
//
// Duas formas, uma lista só:
//   • no desktop, a grade de cartões — sobra espaço e ver tudo ajuda;
//   • no mobile, um botão flutuante que abre a bancada por cima.
// Empilhadas na tela pequena, as cinco ferramentas empurravam o roster (que é
// o que o mestre olha durante a sessão) pra fora da primeira tela, e mostravam
// permanentemente atalhos que ele usa uma vez por sessão.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Settings,
  Store,
  Swords,
  Coins,
  Flame,
  UserPlus,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";

type Ferramenta = {
  titulo: string;
  descricao: string;
  Icon: LucideIcon;
  href?: (mesaId: string) => string;
};

const FERRAMENTAS: Ferramenta[] = [
  {
    titulo: "Notas",
    descricao: "Suas notas de sessão — privadas, só você lê.",
    Icon: ClipboardList,
    href: (id) => `/mesas/${id}/notas`,
  },
  {
    titulo: "Configurações",
    descricao: "Nome da mesa, presença e regras da campanha.",
    Icon: Settings,
    href: (id) => `/mesas/${id}/configuracoes`,
  },
  {
    titulo: "Loot",
    descricao: "Baú de espólios do grupo — libere e deixe se servirem.",
    Icon: Coins,
    href: (id) => `/mesas/${id}/loot`,
  },
  {
    titulo: "Lojas",
    descricao: "O grupo chegou na cidade — abra as lojas pra comprarem e venderem.",
    Icon: Store,
    href: (id) => `/mesas/${id}/loja`,
  },
  {
    titulo: "Iniciativa",
    descricao: "Ordem de turno compartilhada, ao vivo.",
    Icon: Swords,
    href: (id) => `/mesas/${id}/iniciativa`,
  },
  {
    titulo: "Forja da campanha",
    descricao: "Poderes e itens homebrew: aprove o que os jogadores propõem.",
    Icon: Flame,
    href: (id) => `/mesas/${id}/forja`,
  },
  {
    titulo: "Criar herói",
    descricao: "Um NPC seu, um alt de apoio — sem trocar de guia pra montar a ficha.",
    Icon: UserPlus,
    href: (id) => `/herois/criar?mesa=${id}`,
  },
];

export function FerramentasDoMestre({ mesaId }: { mesaId: string }) {
  const [aberta, setAberta] = useState(false);
  const botaoRef = useRef<HTMLButtonElement>(null);

  // Escape fecha e devolve o foco pro botão — a bancada cobre a tela inteira
  // no mobile, e sair dela não pode depender de acertar o X com o polegar.
  useEffect(() => {
    if (!aberta) return;
    function aoTeclar(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setAberta(false);
      botaoRef.current?.focus();
    }
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberta]);

  return (
    <>
      {/* ── Desktop: a grade de sempre ─────────────────────────── */}
      <section className="mt-10 hidden sm:block">
        <h2 className="mb-3 font-serif text-xl font-bold text-ink">Ferramentas do mestre</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {FERRAMENTAS.map((ferramenta) => (
            <li key={ferramenta.titulo}>
              <CartaoDaFerramenta ferramenta={ferramenta} mesaId={mesaId} />
            </li>
          ))}
        </ul>
      </section>

      {/* ── Mobile: botão flutuante ────────────────────────────── */}
      {/* Canto de baixo: em cima é onde mora o botão de menu do SiteNav
          (sticky top-0, z-50), e os dois brigariam pelo mesmo pixel. */}
      <button
        ref={botaoRef}
        onClick={() => setAberta((a) => !a)}
        aria-expanded={aberta}
        aria-controls="bancada-do-mestre"
        aria-label={aberta ? "Fechar ferramentas do mestre" : "Abrir ferramentas do mestre"}
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-insetInk shadow-lg transition-transform hover:bg-brandDark active:scale-95 sm:hidden"
      >
        {aberta ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Wrench className="h-6 w-6" aria-hidden="true" />
        )}
      </button>

      {aberta && (
        <div className="sm:hidden">
          {/* Toque fora fecha. É div e não button porque o conteúdo real está
              logo abaixo; o teclado sai pelo Escape, e o leitor de tela nem
              precisa saber que este véu existe. */}
          <div
            onClick={() => setAberta(false)}
            aria-hidden="true"
            className="fixed inset-0 z-30 bg-black/50"
          />
          <div
            id="bancada-do-mestre"
            role="dialog"
            aria-modal="true"
            aria-label="Ferramentas do mestre"
            className="fixed inset-x-0 bottom-0 z-40 max-h-[80vh] overflow-y-auto rounded-t-2xl border-t border-line bg-surface p-4 pb-24 shadow-2xl"
          >
            <h2 className="mb-3 font-serif text-xl font-bold text-ink">Ferramentas do mestre</h2>
            <ul className="flex flex-col gap-2">
              {FERRAMENTAS.map((ferramenta) => (
                <li key={ferramenta.titulo}>
                  <CartaoDaFerramenta
                    ferramenta={ferramenta}
                    mesaId={mesaId}
                    onNavegar={() => setAberta(false)}
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

function CartaoDaFerramenta({
  ferramenta: { titulo, descricao, Icon, href },
  mesaId,
  onNavegar,
}: {
  ferramenta: Ferramenta;
  mesaId: string;
  onNavegar?: () => void;
}) {
  const conteudo = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-brand">
        <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-serif font-bold text-ink">
          {titulo}
          {!href && (
            <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-inkSoft">
              Em breve
            </span>
          )}
        </span>
        <span className="mt-0.5 block font-sans text-sm leading-snug text-inkSoft">{descricao}</span>
      </span>
    </>
  );

  if (!href) {
    return (
      <div
        aria-disabled="true"
        className="flex items-center gap-3 rounded-2xl border border-dashed border-line p-4 opacity-60"
      >
        {conteudo}
      </div>
    );
  }

  return (
    <Link
      href={href(mesaId)}
      onClick={onNavegar}
      className="flex h-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand/50"
    >
      {conteudo}
    </Link>
  );
}
