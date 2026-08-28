"use client";

// Seção 2 da spec: a bancada do mestre. As quatro ferramentas aparecem aqui
// desde já, mas as que ainda não existem aparecem como "em breve" e não
// clicam — melhor um lugar honesto do que um botão que não faz nada.

import Link from "next/link";
import { ClipboardList, Settings, Store, Swords, Coins, type LucideIcon } from "lucide-react";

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
];

export function FerramentasDoMestre({ mesaId }: { mesaId: string }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 font-semibold text-ink">Ferramentas do mestre</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {FERRAMENTAS.map(({ titulo, descricao, Icon, href }) => {
          const conteudo = (
            <>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface2 text-inkSoft">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-medium text-ink">
                  {titulo}
                  {!href && (
                    <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-inkSoft">
                      Em breve
                    </span>
                  )}
                </span>
                <span className="block text-sm text-inkSoft">{descricao}</span>
              </span>
            </>
          );

          return (
            <li key={titulo}>
              {href ? (
                <Link
                  href={href(mesaId)}
                  className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 transition-shadow hover:shadow-md"
                >
                  {conteudo}
                </Link>
              ) : (
                <div
                  aria-disabled="true"
                  className="flex items-center gap-3 rounded-xl border border-dashed border-line p-3 opacity-60"
                >
                  {conteudo}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
