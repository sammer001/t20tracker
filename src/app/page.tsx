import Link from "next/link";
import { SlidersHorizontal, BookOpen, Wifi, CircleCheck, Clock, Circle, Dices, Users, Zap } from "lucide-react";

const FEATURES = [
  { Icon: SlidersHorizontal, title: "Ficha que se deriva", description: "Atributos, perícias, defesa e carga calculados pelas regras — você escolhe, o motor resolve." },
  { Icon: BookOpen,          title: "Grimório inteligente", description: "Magias filtradas por tradição e escola, exatamente como a sua classe permite." },
  { Icon: Wifi,              title: "Mesas em tempo real",  description: "Convite por código, presença ao vivo — o grupo inteiro na mesma página." },
];

const HERO_PROOF = [
  { Icon: Dices, label: "Regras do Livro Básico" },
  { Icon: Users, label: "Mesas multiplayer" },
  { Icon: Zap,   label: "Nada pra instalar" },
];

const ROADMAP = [
  { Icon: CircleCheck, label: "Lançado",  color: "text-ok",     items: ["Criação de herói", "Mesas multiplayer", "Grimório por tradição e escola", "Loot em tempo real"] },
  { Icon: Clock,       label: "Agora",    color: "text-alert1", items: ["Catálogo das 14 classes", "Origens e devoções completas", "Combate em tempo real", "Forja de homebrew"] },
  { Icon: Circle,      label: "Em breve", color: "text-inkSoft", items: ["Level up", "Mapa interativo", "Anotações do jogador"] },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-canvas">

      {/* HERO — segue o tema, como o resto da página. O escuro (inset) fica só
          dentro da ficha, igual à faixa de vitais na ficha de verdade. */}
      <section className="relative overflow-hidden">
        {/* Malha fina de `line` (o papel quadriculado da mesa), sumindo nas bordas */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(rgb(var(--line) / .7) 1px, transparent 1px)," +
              "linear-gradient(90deg, rgb(var(--line) / .7) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse 80% 70% at 50% 35%, black 30%, transparent 75%)",
          }}
        />

        <div className="relative mx-auto grid max-w-5xl items-center gap-12 px-6 pb-14 pt-10 md:px-12 md:pb-4 md:pt-20 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-inkSoft md:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
              Tormenta20 · grátis
            </p>
            <h1 className="mt-5 text-balance font-serif text-[2.5rem] font-bold leading-[1.04] text-ink md:mt-6 md:text-6xl">
              Role os dados.{" "}
              <span className="text-brand">A ficha</span> faz o resto.
            </h1>
            <p className="mt-5 max-w-md font-sans text-[15px] leading-relaxed text-inkSoft md:mt-6 md:text-base">
              Atributos, perícias, PV e PM derivados direto das regras — e o grupo
              inteiro vendo a mesma ficha, em tempo real.
            </p>
            <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap md:mt-9">
              <Link
                href="/herois/criar"
                className="rounded-full bg-brand px-6 py-3 text-center font-sans text-sm font-bold text-insetInk shadow-lg shadow-brand/25 transition-colors hover:bg-brandDark"
              >
                Criar meu herói
              </Link>
              <Link
                href="/mesas"
                className="rounded-full border border-line bg-surface px-6 py-3 text-center font-sans text-sm font-semibold text-ink transition-colors hover:border-inkSoft"
              >
                Entrar numa mesa →
              </Link>
            </div>
            <ul className="mt-8 hidden flex-wrap gap-x-6 gap-y-2 font-sans text-xs text-inkSoft sm:flex md:mt-10">
              {HERO_PROOF.map(({ Icon, label }) => (
                <li key={label} className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} aria-hidden />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <HeroSheetPreview />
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

// ─── Prévia da ficha no hero: o produto real, não uma ilustração ─────
// Arcanista elfo de 5º nível com números coerentes com o Livro Básico
// (PV 8+CON e 2+CON/nível, PM 6/nível, Misticismo = ½ nível + INT + 2).
const PREVIEW_ATTRS = [
  { abbr: "FOR", mod: "0" },
  { abbr: "DES", mod: "+2" },
  { abbr: "CON", mod: "+1" },
  { abbr: "INT", mod: "+4" },
  { abbr: "SAB", mod: "+1" },
  { abbr: "CAR", mod: "0" },
];

function HeroSheetPreview() {
  return (
    <div className="relative mx-auto w-full max-w-sm lg:ml-auto lg:mr-0">
      <div className="rounded-2xl border border-insetLine bg-inset p-4 shadow-2xl shadow-ink/20 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand font-serif text-lg font-bold text-insetInk">
            K
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-lg font-bold leading-tight text-insetInk">Kaelen</p>
            <p className="font-sans text-[11px] text-insetSoft">Elfo · Arcanista 5</p>
          </div>
          <div className="rounded-lg border border-insetLine px-2.5 py-1 text-center">
            <p className="font-sans text-[9px] uppercase tracking-wider text-insetSoft">Defesa</p>
            <p className="font-serif text-base font-bold leading-none text-insetInk">12</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <PreviewBar label="Pontos de Vida" current={18} max={21} fillClass="bg-gradient-to-r from-pv to-brand pv-glow" />
          <PreviewBar label="Pontos de Mana" current={22} max={30} fillClass="bg-gradient-to-r from-pmDeep to-pm mana-glow motion-safe:animate-mana-pulse" />
        </div>

        <div className="mt-5 grid grid-cols-6 gap-1 sm:gap-1.5">
          {PREVIEW_ATTRS.map((a) => (
            <div key={a.abbr} className="rounded-lg border border-insetLine bg-white/5 py-1.5 text-center">
              <div className="font-sans text-[8px] uppercase tracking-wider text-insetSoft">{a.abbr}</div>
              <div className="font-sans text-sm font-bold text-insetInk">{a.mod}</div>
            </div>
          ))}
        </div>

        {/* Alinhado à direita: o canto esquerdo é da rolagem flutuante abaixo */}
        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-insetLine pt-4">
          <span className="font-sans text-[10px] uppercase tracking-wider text-insetSoft">Ruínas de Karak</span>
          <div className="flex -space-x-1.5">
            {["A", "B", "C"].map((p) => (
              <span key={p} className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-inset bg-insetLine font-sans text-[10px] font-bold text-insetInk">
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Rolagem resolvida — o "faz o resto" do título, em um número */}
      <div className="absolute -bottom-5 left-3 rounded-xl border border-line bg-surface px-4 py-2.5 shadow-xl shadow-ink/15 sm:-bottom-6 sm:-left-8">
        <p className="font-sans text-[9px] font-semibold uppercase tracking-wider text-inkSoft">d20 · Misticismo</p>
        <p className="font-sans text-sm text-ink tabular-nums">
          17 <span className="text-inkSoft">+ 8 =</span>{" "}
          <span className="font-serif text-lg font-bold text-brand">25</span>
        </p>
      </div>
    </div>
  );
}

function PreviewBar({ label, current, max, fillClass }: { label: string; current: number; max: number; fillClass: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="font-sans text-[10px] uppercase tracking-widest text-insetSoft">{label}</span>
        <span className="font-serif text-sm text-insetInk tabular-nums">
          {current} <span className="text-insetSoft">/ {max}</span>
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-insetLine/70">
        <div className={`absolute left-0 top-0 h-full rounded-full ${fillClass}`} style={{ width: `${Math.round((current / max) * 100)}%` }} />
      </div>
    </div>
  );
}
