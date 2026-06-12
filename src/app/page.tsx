// ============================================================
// LANDING — T20 Tracker (hero "Tempestade" + capacidades + roadmap)
// ============================================================
// O hero usa a família `inset` (que NÃO flipa com o tema) — é sempre
// escuro, o pôster da marca. O corpo abaixo veste tokens e segue o
// tema ativo: no claro vira o híbrido validado no design.

import Link from "next/link";

const FEATURES = [
  { icon: "⚙️", title: "Ficha que se deriva", description: "Atributos, perícias, defesa e carga calculados pelas regras — você escolhe, o motor resolve." },
  { icon: "🔮", title: "Grimório inteligente", description: "Magias filtradas por tradição e escola, exatamente como a sua classe permite." },
  { icon: "🎲", title: "Mesas em tempo real", description: "Convite por código, presença ao vivo — o grupo inteiro na mesma página." },
];

const ROADMAP: { state: "done" | "now" | "soon"; label: string; items: string[] }[] = [
  { state: "done", label: "✓ Lançado", items: ["Criação de personagem", "Mesas multiplayer", "Grimório por tradição e escola"] },
  { state: "now", label: "◐ Agora", items: ["Catálogo das 14 classes", "Origens e devoções completas"] },
  { state: "soon", label: "○ Em breve", items: ["Combate e iniciativa", "Loot em tempo real", "Forja de homebrew", "Level up"] },
];

const ROADMAP_COLOR: Record<string, string> = { done: "text-ok", now: "text-alert1", soon: "text-inkSoft" };

export default function Home() {
  return (
    <main className="min-h-screen bg-canvas">
      {/* ─── HERO (sempre escuro — tokens inset não flipam) ─── */}
      <section
        className="bg-inset px-4 pb-16 pt-20 text-center"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 75% 60% at 88% -10%, rgba(181,23,37,.55) 0%, rgba(181,23,37,0) 60%)," +
            "radial-gradient(ellipse 60% 45% at 50% 108%, rgba(27,168,160,.28) 0%, rgba(27,168,160,0) 65%)",
        }}
      >
        <h1 className="mx-auto max-w-3xl font-serif text-4xl font-bold leading-tight text-insetInk md:text-6xl">
          Sua mesa de <span className="text-brand">Tormenta20</span>, viva.
        </h1>
        <p className="mx-auto mt-4 max-w-xl font-sans text-sm leading-relaxed text-insetSoft md:text-base">
          Crie fichas que se calculam sozinhas, jogue com seu grupo em tempo real
          e carregue Arton no bolso — de graça, no navegador.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/personagens/criar"
            className="rounded-full bg-brand px-6 py-3 font-sans text-sm font-bold text-surface shadow-[0_0_18px_rgba(213,33,34,.45)] transition-colors hover:bg-brandDark"
          >
            Criar Personagem
          </Link>
          <Link
            href="/regras"
            className="rounded-full border border-pm px-6 py-3 font-sans text-sm font-semibold text-pm shadow-[0_0_12px_rgba(54,214,206,.3)] transition-colors hover:bg-pm/10"
          >
            Explorar Regras
          </Link>
        </div>
      </section>

      {/* ─── CAPACIDADES (segue o tema) ─── */}
      <section className="mx-auto max-w-5xl px-4 py-14">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">O que a ferramenta faz</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-line bg-surface p-5">
              <span className="text-2xl" aria-hidden>{f.icon}</span>
              <h2 className="mt-3 font-serif text-lg font-bold text-ink">{f.title}</h2>
              <p className="mt-1 font-sans text-sm leading-relaxed text-inkSoft">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── ROADMAP ─── */}
      <section className="mx-auto max-w-5xl px-4 pb-16">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Roadmap</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {ROADMAP.map((col) => (
            <div key={col.state} className="rounded-2xl border border-line bg-surface p-5">
              <p className={`font-sans text-sm font-bold ${ROADMAP_COLOR[col.state]}`}>{col.label}</p>
              <ul className="mt-2 space-y-1">
                {col.items.map((item) => (
                  <li key={item} className="font-sans text-sm text-inkSoft">{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ─── RODAPÉ ─── */}
      <footer className="border-t border-line bg-surface px-4 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <p className="font-serif font-bold"><span className="text-brand">T20</span> <span className="text-ink">Tracker</span></p>
          <p className="font-sans text-xs text-inkSoft">Tormenta20 é © Jambô Editora. Projeto de fãs, sem fins lucrativos.</p>
        </div>
      </footer>
    </main>
  );
}
