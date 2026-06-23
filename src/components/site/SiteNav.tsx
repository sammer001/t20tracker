"use client";

// ============================================================
// SITENAV — navbar do T20 Tracker (sticky, dropdowns, mobile)
// ============================================================
// Desktop: 3 dropdowns (hover abre, clique alterna, Escape/clique-fora
// fecha). Mobile: hambúrguer → acordeão com as mesmas seções.
// Sessão chega como prop (lida server-side no layout).

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

type MenuItem = { href: string; title: string; description: string; icon: string };
type Menu = { id: string; label: string; items: MenuItem[]; bigCards?: boolean };

const MENUS: Menu[] = [
  {
    id: "jogar",
    label: "Jogar Agora",
    bigCards: true,
    items: [
      { href: "/personagens/criar", title: "Criar Personagem", icon: "⚔️", description: "Do atributo à magia, com as regras derivando tudo." },
      { href: "/personagens", title: "Meus Personagens", icon: "📜", description: "Sua biblioteca de fichas, salva na nuvem." },
      { href: "/mesas", title: "Campanhas", icon: "🗺️", description: "Crie a mesa, convide o grupo, jogue em tempo real." },
    ],
  },
  {
    id: "regras",
    label: "Regras",
    items: [
      { href: "/regras/racas", title: "Raças", icon: "🧬", description: "As heranças de Arton, com seus bônus." },
      { href: "/regras/classes", title: "Classes", icon: "🛡️", description: "As 14 classes do Livro Básico." },
      { href: "/regras", title: "Regras Gerais", icon: "📖", description: "Testes, combate e magia — em construção." },
    ],
  },
  {
    id: "comunidade",
    label: "Comunidade",
    items: [
      { href: "/forja", title: "Explorar a Forja", icon: "🔥", description: "Conteúdo criado pela comunidade." },
      { href: "/forja/criar", title: "Forjar Conteúdo", icon: "🛠️", description: "Crie raças, classes e poderes homebrew." },
      { href: "/forja/minha", title: "Minha Forja", icon: "📦", description: "Suas criações, num lugar só." },
    ],
  },
];

export function SiteNav({ userEmail }: { userEmail: string | null }) {
  const [open, setOpen] = useState<string | null>(null);   // dropdown desktop
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // Fecha com Escape e com clique fora.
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
                      <span className="text-lg" aria-hidden>{item.icon}</span>
                      <span className="block">
                        <span className="block font-serif text-sm font-bold text-ink">{item.title}</span>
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
                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand font-sans text-sm font-bold uppercase text-surface"
              >
                {userEmail[0]}
              </button>
              {open === "user" && (
                <div className="absolute right-0 top-full w-56 space-y-1 rounded-2xl border border-line bg-surface p-2 shadow-xl shadow-ink/10">
                  <p className="truncate px-3 py-1 font-sans text-[11px] text-inkSoft">{userEmail}</p>
                  <Link href="/mesas" onClick={() => setOpen(null)} className="block rounded-lg px-3 py-2 font-sans text-sm text-ink hover:bg-surface2">Minhas Campanhas</Link>
                  <Link href="/personagens" onClick={() => setOpen(null)} className="block rounded-lg px-3 py-2 font-sans text-sm text-ink hover:bg-surface2">Meus Personagens</Link>
                  <form action="/auth/signout" method="post">
                    <button type="submit" className="w-full rounded-lg px-3 py-2 text-left font-sans text-sm text-brand hover:bg-surface2">Sair</button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="rounded-full bg-brand px-4 py-1.5 font-sans text-sm font-semibold text-surface transition-colors hover:bg-brandDark">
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
          className="rounded-lg border border-line px-3 py-2 font-sans text-sm text-ink md:hidden"
        >
          ☰
        </button>
      </div>

      {/* Mobile: painel acordeão */}
      {mobileOpen && (
        <div className="border-t border-line bg-surface px-4 py-3 md:hidden">
          {MENUS.map((menu) => (
            <div key={menu.id} className="mb-3">
              <p className="mb-1 font-sans text-[10px] font-semibold uppercase tracking-widest text-inkSoft">{menu.label}</p>
              {menu.items.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="block rounded-lg px-2 py-2 font-serif text-sm text-ink hover:bg-surface2">
                  <span aria-hidden className="mr-2">{item.icon}</span>{item.title}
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
              <Link href="/login" onClick={() => setMobileOpen(false)} className="rounded-full bg-brand px-4 py-1.5 font-sans text-sm font-semibold text-surface">Entrar</Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
