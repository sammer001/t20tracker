// ============================================================
// Landing page — direção alternativa (apenas DEV)
// ============================================================
// Inspirado na composição do dndbeyond.com: em vez de dois grids de
// cards 3x idênticos empilhados, cada capacidade principal vira um
// "capítulo" full-width com um visual fiel ao produto real (não um
// ícone genérico num card). Paleta e fonte seguem os tokens já
// estabelecidos do site — a inspiração é estrutural, não de marca.
//
// Rota: /dev/new-home — promover para src/app/page.tsx quando aprovada.

import Link from "next/link";
import { CircleCheck, Clock, Circle } from "lucide-react";

const ROADMAP = [
  { Icon: CircleCheck, label: "Lançado",  color: "text-ok",     items: ["Criação de herói", "Mesas multiplayer", "Grimório por tradição e escola", "Loot em tempo real"] },
  { Icon: Clock,       label: "Agora",    color: "text-alert1", items: ["Catálogo das 14 classes", "Origens e devoções completas", "Combate em tempo real", "Forja de homebrew"] },
  { Icon: Circle,      label: "Em breve", color: "text-inkSoft", items: ["Level up", "Mapa interativo", "Anotações do jogador"] },
];

export default function NewHome() {
  return (
    <main className="relative min-h-screen">
      <AmbientClouds />

      {/* HERO — mesmo canvas do resto da página; a atmosfera vem das nuvens, não de uma caixa própria */}
      <section className="mx-auto max-w-5xl px-6 pb-20 pt-24 md:px-12">
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-inkSoft">
          T20 Tracker
        </p>
        <h1 className="mt-3 max-w-2xl text-balance font-serif text-5xl font-bold leading-[1.05] text-ink md:text-7xl">
          Sua mesa de{" "}
          <span className="text-brand">Tormenta20,</span>{" "}
          viva.
        </h1>
        <p className="mt-6 max-w-md font-sans text-sm leading-relaxed text-inkSoft md:text-base">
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
            className="rounded-full border border-pmInk px-6 py-3 font-sans text-sm font-semibold text-pmInk transition-colors hover:bg-pmInk/10"
          >
            Explorar Regras
          </Link>
        </div>
      </section>

      {/* CAPÍTULO 1 — Ficha que se deriva */}
      <FeatureChapter
        eyebrow="Ficha de herói"
        title="Sua ficha se calcula sozinha"
        body="Atributos, perícias, defesa e carga — você escolhe raça, classe e origem, e o motor resolve o resto. Nada de somar modificador na mão."
        cta={{ label: "Criar Herói", href: "/herois/criar" }}
        visual={<VitalsPreview />}
      />

      {/* CAPÍTULO 2 — Grimório inteligente */}
      <FeatureChapter
        reverse
        eyebrow="Grimório"
        title="Magias que sabem o que você pode lançar"
        body="O grimório filtra por tradição e escola, exatamente como a sua classe permite — sem vasculhar o livro pra achar o que é válido."
        cta={{ label: "Explorar Regras", href: "/regras" }}
        visual={<SpellbookPreview />}
      />

      {/* CAPÍTULO 3 — Mesas em tempo real */}
      <FeatureChapter
        eyebrow="Mesas"
        title="O grupo inteiro, na mesma página"
        body="Convite por código, presença ao vivo — todo mundo vê a mesma ficha, o mesmo HP, o mesmo grupo reunido, sem sair do navegador."
        cta={{ label: "Ver Campanhas", href: "/mesas" }}
        visual={<TablePreview />}
      />

      {/* ESTADO DO PROJETO — faixa única, não um terceiro grid de cards */}
      <section className="mx-auto max-w-5xl px-6 py-16 md:px-12">
        <h2 className="font-serif text-2xl font-bold text-ink md:text-3xl">Estado do projeto</h2>
        <div className="mt-6 overflow-hidden rounded-2xl border border-line">
          <div className="grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
            {ROADMAP.map(({ Icon, label, color, items }) => (
              <div key={label} className="bg-surface p-6">
                <div className={`flex items-center gap-2 ${color}`}>
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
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
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-line bg-surface py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 md:px-12">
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

// ─── Capítulo full-width (imagem/visual + texto, lados alternados) ────
function FeatureChapter({
  reverse,
  eyebrow,
  title,
  body,
  cta,
  visual,
}: {
  reverse?: boolean;
  eyebrow: string;
  title: string;
  body: string;
  cta: { label: string; href: string };
  visual: React.ReactNode;
}) {
  return (
    <section
      className={`mx-auto grid max-w-5xl items-center gap-10 px-6 py-20 md:px-12 lg:grid-cols-2 lg:gap-16 ${
        reverse ? "lg:[&>*:first-child]:order-2" : ""
      }`}
    >
      <div>
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
          {eyebrow}
        </p>
        <h2 className="mt-3 text-balance font-serif text-3xl font-bold leading-tight text-ink md:text-4xl">
          {title}
        </h2>
        <p className="mt-4 max-w-md font-sans text-sm leading-relaxed text-inkSoft md:text-base">
          {body}
        </p>
        <Link
          href={cta.href}
          className="mt-6 inline-block rounded-full border border-line px-5 py-3 font-sans text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
        >
          {cta.label} →
        </Link>
      </div>
      <div>{visual}</div>
    </section>
  );
}

// ─── Nuvens ambiente — duas manchas de cor sempre visíveis atrás da página,
// uma ancorada no topo (carmesim da marca) e outra na base (pmInk: variante
// escura do ciano de Mana, legível sobre o canvas claro — o pm puro
// desbotava demais no fundo branco). Deriva orgânica e lenta via CSS puro.
function AmbientClouds() {
  // Estilo inline para geometria/blur/animação: as classes utilitárias
  // (h-[70vh], blur-3xl, -z-10 etc.) não estavam sendo extraídas pelo
  // Turbopack para este arquivo novo nesta sessão de dev — inline + as
  // keyframes puras do globals.css contornam o scanner e sempre funcionam.
  return (
    <div
      aria-hidden
      className="pointer-events-none overflow-hidden"
      style={{ position: "fixed", inset: 0, zIndex: -10 }}
    >
      <div
        className="cloud-blob"
        style={{
          position: "absolute",
          top: "-15%",
          left: "50%",
          width: "70vh",
          height: "70vh",
          transform: "translate(-50%, 0)",
          borderRadius: "9999px",
          filter: "blur(72px)",
          background: "radial-gradient(circle, rgb(var(--pv) / 0.30) 0%, rgb(var(--pv) / 0) 70%)",
          animationName: "cloud-drift-a",
          animationDuration: "24s",
        }}
      />
      <div
        className="cloud-blob"
        style={{
          position: "absolute",
          bottom: "-15%",
          left: "30%",
          width: "65vh",
          height: "65vh",
          borderRadius: "9999px",
          filter: "blur(72px)",
          background: "radial-gradient(circle, rgb(var(--pmInk) / 0.28) 0%, rgb(var(--pmInk) / 0) 70%)",
          animationName: "cloud-drift-b",
          animationDuration: "28s",
        }}
      />
    </div>
  );
}

// ─── Visual 1: réplica fiel da faixa de vitais (glow bioluminescente) ──
function VitalsPreview() {
  return (
    <div className="rounded-xl border border-insetLine bg-inset p-5 shadow-inner shadow-black/40">
      <MiniBar label="Pontos de Vida" current={28} max={34} pct={82} fillClass="bg-gradient-to-r from-pv to-brand pv-glow" />
      <div className="mt-4">
        <MiniBar label="Pontos de Mana" current={11} max={14} pct={78} fillClass="bg-gradient-to-r from-pmDeep to-pm mana-glow motion-safe:animate-mana-pulse" />
      </div>
      <div className="mt-5 grid grid-cols-4 gap-2">
        {[
          { abbr: "FOR", mod: "+3" },
          { abbr: "DES", mod: "+2" },
          { abbr: "CON", mod: "+4" },
          { abbr: "SAB", mod: "+1" },
        ].map((a) => (
          <div key={a.abbr} className="rounded-lg border border-insetLine bg-white/5 py-2 text-center">
            <div className="text-[9px] uppercase tracking-wider text-insetSoft">{a.abbr}</div>
            <div className="text-sm font-bold text-insetInk">{a.mod}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniBar({ label, current, max, pct, fillClass }: { label: string; current: number; max: number; pct: number; fillClass: string }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] uppercase tracking-widest text-insetSoft font-sans">{label}</span>
        <span className="text-sm font-serif text-insetInk tabular-nums">
          {current} <span className="text-insetSoft">/ {max}</span>
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-insetLine/70">
        <div className={`absolute left-0 top-0 h-full rounded-full ${fillClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── Visual 2: réplica fiel dos cards de magia por escola ──────────────
function SpellbookPreview() {
  const spells = [
    { name: "Bola de Fogo", school: "Evocação", circle: "3º círc.", cost: "6 PM", cls: "border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/40", badge: "bg-orange-100 border-orange-300 text-orange-700 dark:bg-orange-900/40 dark:border-orange-700 dark:text-orange-300" },
    { name: "Curar Ferimentos", school: "Abjuração", circle: "1º círc.", cost: "2 PM", cls: "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40", badge: "bg-amber-100 border-amber-300 text-amber-700 dark:bg-amber-900/40 dark:border-amber-700 dark:text-amber-300" },
    { name: "Detectar Magia", school: "Adivinhação", circle: "truque", cost: "0 PM", cls: "border-teal-200 bg-teal-50 dark:border-teal-800 dark:bg-teal-950/40", badge: "bg-teal-100 border-teal-300 text-teal-700 dark:bg-teal-900/40 dark:border-teal-700 dark:text-teal-300" },
  ];
  return (
    <div className="space-y-2.5">
      {spells.map((sp) => (
        <div key={sp.name} className={`rounded-lg border px-3.5 py-2.5 ${sp.cls}`}>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-serif font-semibold text-ink">{sp.name}</p>
            <span className={`text-[8px] font-sans font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border shrink-0 ${sp.badge}`}>
              {sp.school}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-[10px] font-sans text-inkSoft">
            <span>{sp.cost}</span>
            <span>{sp.circle}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Visual 3: presença ao vivo + convite de mesa ──────────────────────
function TablePreview() {
  const players = ["A", "B", "C", "D"];
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-ok opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ok" />
          </span>
          <span className="font-sans text-xs font-semibold text-ok">Ao vivo</span>
        </div>
        <span className="font-sans text-[10px] uppercase tracking-wider text-inkSoft">Mesa · Ruínas de Karak</span>
      </div>
      <div className="mt-4 flex -space-x-2">
        {players.map((p) => (
          <div
            key={p}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface bg-brand font-sans text-xs font-bold text-surface"
          >
            {p}
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between rounded-lg border border-dashed border-line bg-canvas px-3 py-2">
        <span className="font-sans text-[11px] text-inkSoft">Código do convite</span>
        <span className="font-serif text-sm font-bold tracking-widest text-brand">KR7X-2Q</span>
      </div>
    </div>
  );
}
