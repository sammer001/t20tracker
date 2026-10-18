"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Sword, ScrollText, Map, Dna, Shield, BookOpen,
  Flame, Wrench, Package, Menu, Library, type LucideIcon,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

type MenuItem  = { href: string; title: string; description: string; Icon: LucideIcon; badge?: string };
type MenuGroup = { id: string; label: string; items: MenuItem[]; bigCards?: boolean };

const MENUS: MenuGroup[] = [
  {
    id: "jogar",
    label: "Jogar Agora",
    bigCards: true,
    items: [
      { href: "/herois/criar", title: "Criar Herói", Icon: Sword,      description: "Do atributo à magia, com as regras derivando tudo." },
      { href: "/herois",       title: "Meus Heróis", Icon: ScrollText, description: "Sua biblioteca de fichas, salva na nuvem." },
      { href: "/mesas",             title: "Campanhas",        Icon: Map,        description: "Crie a mesa, convide o grupo, jogue em tempo real." },
    ],
  },
  {
    id: "regras",
    label: "Regras",
    items: [
      { href: "/compendio",      title: "Compêndio",     Icon: Library,  description: "Magias, itens, poderes, origens e deuses." },
      { href: "/regras/racas",   title: "Raças",         Icon: Dna,      description: "As heranças de Arton, com seus bônus." },
      { href: "/regras/classes", title: "Classes",       Icon: Shield,   description: "Livro Básico e Heróis de Arton." },
      { href: "/regras",         title: "Regras Gerais", Icon: BookOpen, description: "Testes, combate e magia — em construção." },
    ],
  },
  {
    id: "comunidade",
    label: "Comunidade",
    items: [
      { href: "/forja",        title: "Explorar a Forja", Icon: Flame,   description: "Conteúdo criado pela comunidade.", badge: "Em breve" },
      { href: "/forja/criar",  title: "Forjar Conteúdo",  Icon: Wrench,  description: "Crie poderes e itens homebrew." },
      { href: "/forja/minha",  title: "Minha Forja",      Icon: Package, description: "Suas criações, num lugar só." },
    ],
  },
];

export function SiteNav({ userEmail }: { userEmail: string | null }) {
  const [open, setOpen]           = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setOpen(null); setMobileOpen(false); }
    }
    function onClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <nav ref={navRef} className="sticky top-0 z-50 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-serif text-lg font-bold tracking-wide" onClick={() => setOpen(null)}>
          <span className="text-brand">T20</span> <span className="text-ink">Tracker</span>
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-1 md:flex">
          {MENUS.map((menu) => (
            <div key={menu.id} className="relative" onMouseEnter={() => setOpen(menu.id)} onMouseLeave={() => setOpen((o) => (o === menu.id ? null : o))}>
              <button
                type="button"
                aria-expanded={open === menu.id}
                onClick={() => setOpen((o) => (o === menu.id ? null : menu.id))}
                className={`rounded-lg px-3 py-2 font-sans text-sm transition-colors ${
                  open === menu.id ? "text-brand" : "text-inkSoft hover:text-ink"
                }`}
              >
                {menu.label} <span aria-hidden className="text-[10px]">▾</span>
              </button>
              {open === menu.id && (
                <div className={`absolute left-1/2 top-full -translate-x-1/2 rounded-2xl border border-line bg-surface p-3 shadow-xl shadow-ink/10 ${menu.bigCards ? "grid w-[560px] grid-cols-3 gap-2" : "w-72 space-y-1"}`}>
                  {menu.items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(null)}
                      className={`block rounded-xl border border-transparent p-3 transition-colors hover:border-line hover:bg-surface2 ${menu.bigCards ? "" : "flex items-start gap-3"}`}
                    >
                      {menu.bigCards ? (
                        <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-canvas">
                          <item.Icon className="h-4 w-4 text-brand" strokeWidth={1.5} aria-hidden />
                        </div>
                      ) : (
                        <item.Icon className="mt-0.5 h-4 w-4 shrink-0 text-inkSoft" strokeWidth={1.5} aria-hidden />
                      )}
                      <span className="block">
                        <span className="flex items-center gap-1.5">
                          <span className="font-serif text-sm font-bold text-ink">{item.title}</span>
                          {item.badge && (
                            <span className="rounded-full border border-line bg-canvas px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-wide text-inkSoft">
                              {item.badge}
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block font-sans text-[11px] leading-snug text-inkSoft">{item.description}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Direita: tema + auth */}
        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          {userEmail ? (
            <div className="relative" onMouseEnter={() => setOpen("user")} onMouseLeave={() => setOpen((o) => (o === "user" ? null : o))}>
              <button
                type="button"
                aria-expanded={open === "user"}
                onClick={() => setOpen((o) => (o === "user" ? null : "user"))}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand font-sans text-sm font-bold uppercase text-insetInk"
              >
                {userEmail[0]}
              </button>
              {open === "user" && (
                <div className="absolute right-0 top-full w-56 space-y-1 rounded-2xl border border-line bg-surface p-2 shadow-xl shadow-ink/10">
                  <p className="truncate px-3 py-1 font-sans text-[11px] text-inkSoft">{userEmail}</p>
                  <Link href="/mesas"       onClick={() => setOpen(null)} className="block rounded-lg px-3 py-2 font-sans text-sm text-ink hover:bg-surface2">Minhas Campanhas</Link>
                  <Link href="/herois" onClick={() => setOpen(null)} className="block rounded-lg px-3 py-2 font-sans text-sm text-ink hover:bg-surface2">Meus Heróis</Link>
                  <form action="/auth/signout" method="post">
                    <button type="submit" className="w-full rounded-lg px-3 py-2 text-left font-sans text-sm text-brand hover:bg-surface2">Sair</button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="rounded-full bg-brand px-4 py-1.5 font-sans text-sm font-semibold text-insetInk transition-colors hover:bg-brandDark">
              Entrar
            </Link>
          )}
        </div>

        {/* Mobile: hambúrguer */}
        <button
          type="button"
          aria-label="Abrir menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((m) => !m)}
          className="rounded-lg border border-line p-2 text-ink md:hidden"
        >
          <Menu className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        </button>
      </div>

      {/* Mobile: painel acordeão */}
      {mobileOpen && (
        <div className="border-t border-line bg-surface px-4 py-3 md:hidden">
          {MENUS.map((menu) => (
            <div key={menu.id} className="mb-3">
              <p className="mb-1 font-sans text-[10px] font-semibold uppercase tracking-widest text-inkSoft">{menu.label}</p>
              {menu.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2 py-2 font-serif text-sm text-ink hover:bg-surface2"
                >
                  <item.Icon className="h-3.5 w-3.5 shrink-0 text-inkSoft" strokeWidth={1.5} aria-hidden />
                  {item.title}
                  {item.badge && (
                    <span className="rounded-full border border-line px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-wide text-inkSoft">
                      {item.badge}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-line pt-3">
            <ThemeToggle />
            {userEmail ? (
              <form action="/auth/signout" method="post">
                <button type="submit" className="rounded-full border border-line px-4 py-1.5 font-sans text-sm text-brand">Sair</button>
              </form>
            ) : (
              <Link href="/login" onClick={() => setMobileOpen(false)} className="rounded-full bg-brand px-4 py-1.5 font-sans text-sm font-semibold text-insetInk">Entrar</Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
