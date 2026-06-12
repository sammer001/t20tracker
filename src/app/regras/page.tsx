import Link from "next/link";

const SECTIONS = [
  { href: "/regras/racas", icon: "🧬", title: "Raças", description: "As heranças de Arton: bônus, história e identidade de cada povo.", ready: true },
  { href: "/regras/classes", icon: "🛡️", title: "Classes", description: "As 14 classes do Livro Básico — PV, PM, perícias e habilidades.", ready: true },
  { href: "/regras", icon: "📖", title: "Regras Gerais", description: "Testes, combate, condições e magia. Em construção.", ready: false },
];

export default function RegrasPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Regras</p>
      <h1 className="font-serif text-3xl font-bold text-ink">O sistema, explicado</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {SECTIONS.map((s) =>
          s.ready ? (
            <Link key={s.title} href={s.href} className="rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-brand/50">
              <span className="text-3xl" aria-hidden>{s.icon}</span>
              <h2 className="mt-3 font-serif text-xl font-bold text-ink">{s.title}</h2>
              <p className="mt-1 font-sans text-sm leading-relaxed text-inkSoft">{s.description}</p>
            </Link>
          ) : (
            <div key={s.title} className="rounded-2xl border border-dashed border-line bg-surface2 p-6 opacity-75">
              <span className="text-3xl grayscale" aria-hidden>{s.icon}</span>
              <h2 className="mt-3 font-serif text-xl font-bold text-inkSoft">
                {s.title}{" "}
                <span className="rounded-full border border-line px-2 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-widest">em breve</span>
              </h2>
              <p className="mt-1 font-sans text-sm leading-relaxed text-inkSoft">{s.description}</p>
            </div>
          )
        )}
      </div>
    </main>
  );
}
