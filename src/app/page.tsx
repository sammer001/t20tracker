import Link from "next/link";
import { SlidersHorizontal, BookOpen, Wifi, CircleCheck, Clock, Circle } from "lucide-react";

const FEATURES = [
  { Icon: SlidersHorizontal, title: "Ficha que se deriva", description: "Atributos, perícias, defesa e carga calculados pelas regras — você escolhe, o motor resolve." },
  { Icon: BookOpen,          title: "Grimório inteligente", description: "Magias filtradas por tradição e escola, exatamente como a sua classe permite." },
  { Icon: Wifi,              title: "Mesas em tempo real",  description: "Convite por código, presença ao vivo — o grupo inteiro na mesma página." },
];

const ROADMAP = [
  { Icon: CircleCheck, label: "Lançado",  color: "text-ok",     items: ["Criação de herói", "Mesas multiplayer", "Grimório por tradição e escola", "Loot em tempo real"] },
  { Icon: Clock,       label: "Agora",    color: "text-alert1", items: ["Catálogo das 14 classes", "Origens e devoções completas", "Combate em tempo real", "Forja de homebrew"] },
  { Icon: Circle,      label: "Em breve", color: "text-inkSoft", items: ["Level up", "Mapa interativo", "Anotações do jogador"] },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-canvas">

      {/* HERO — sempre escuro; tokens inset não flipam com o tema */}
      <section
        className="bg-inset px-6 pb-20 pt-24 md:px-12"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 75% 60% at 88% -10%, rgba(181,23,37,.55) 0%, rgba(181,23,37,0) 60%)," +
            "radial-gradient(ellipse 60% 45% at 50% 108%, rgba(27,168,160,.28) 0%, rgba(27,168,160,0) 65%)",
        }}
      >
        <div className="mx-auto max-w-5xl">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-insetSoft">
            T20 Tracker
          </p>
          <h1 className="mt-3 max-w-2xl font-serif text-5xl font-bold leading-[1.05] text-insetInk md:text-7xl">
            Sua mesa de{" "}
            <span className="text-brand">Tormenta20,</span>{" "}
            viva.
          </h1>
          <p className="mt-6 max-w-md font-sans text-sm leading-relaxed text-insetSoft md:text-base">
            Crie fichas que se calculam sozinhas, jogue com seu grupo em tempo real
            e carregue Arton no bolso — de graça, no navegador.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/herois/criar"
              className="rounded-full bg-brand px-6 py-3 font-sans text-sm font-bold text-surface shadow-[0_0_18px_rgba(213,33,34,.45)] transition-colors hover:bg-brandDark"
            >
              Criar Herói
            </Link>
            <Link
              href="/regras"
              className="rounded-full border border-pm px-6 py-3 font-sans text-sm font-semibold text-pm shadow-[0_0_12px_rgba(54,214,206,.3)] transition-colors hover:bg-pm/10"
            >
              Explorar Regras
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-5xl px-6 py-16 md:px-12">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
          O que a ferramenta faz
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {FEATURES.map(({ Icon, title, description }) => (
            <div key={title} className="rounded-2xl border border-line bg-surface p-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-canvas">
                <Icon className="h-4 w-4 text-brand" strokeWidth={1.5} />
              </div>
              <h2 className="mt-4 font-serif text-lg font-bold text-ink">{title}</h2>
              <p className="mt-1.5 font-sans text-sm leading-relaxed text-inkSoft">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ROADMAP */}
      <section className="mx-auto max-w-5xl px-6 pb-20 md:px-12">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
          Roadmap
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {ROADMAP.map(({ Icon, label, color, items }) => (
            <div key={label} className="rounded-2xl border border-line bg-surface p-6">
              <div className={`flex items-center gap-2 ${color}`}>
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <p className="font-sans text-sm font-bold">{label}</p>
              </div>
              <ul className="mt-3 space-y-1.5">
                {items.map((item) => (
                  <li key={item} className="font-sans text-sm text-inkSoft">{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-line bg-surface px-6 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <p className="font-serif font-bold">
            <span className="text-brand">T20</span>{" "}
            <span className="text-ink">Tracker</span>
          </p>
          <p className="font-sans text-xs text-inkSoft">
            Tormenta20 é © Jambô Editora. Projeto de fãs, sem fins lucrativos.
          </p>
        </div>
      </footer>
    </main>
  );
}
