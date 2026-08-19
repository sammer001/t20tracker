import Link from "next/link";
import { Dna, Shield, BookOpen, type LucideIcon } from "lucide-react";

const SECTIONS: { href: string; Icon: LucideIcon; title: string; description: string; ready: boolean }[] = [
  { href: "/regras/racas",   Icon: Dna,      title: "Raças",         description: "As heranças de Arton: bônus, história e identidade de cada povo.", ready: true },
  { href: "/regras/classes", Icon: Shield,   title: "Classes",       description: "As 14 classes do Livro Básico — PV, PM, perícias e habilidades.", ready: true },
  { href: "/regras",         Icon: BookOpen, title: "Regras Gerais", description: "Testes, combate, condições e magia. Em construção.", ready: false },
];

export default function RegrasPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Regras</p>
      <h1 className="font-serif text-3xl font-bold text-ink">O sistema, explicado</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {SECTIONS.map(({ href, Icon, title, description, ready }) =>
          ready ? (
            <Link key={title} href={href} className="rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-brand/50">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas">
                <Icon className="h-5 w-5 text-brand" strokeWidth={1.5} aria-hidden />
              </div>
              <h2 className="mt-4 font-serif text-xl font-bold text-ink">{title}</h2>
              <p className="mt-1 font-sans text-sm leading-relaxed text-inkSoft">{description}</p>
            </Link>
          ) : (
            <div key={title} className="rounded-2xl border border-dashed border-line bg-surface2 p-6 opacity-75">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas">
                <Icon className="h-5 w-5 text-inkSoft" strokeWidth={1.5} aria-hidden />
              </div>
              <h2 className="mt-4 font-serif text-xl font-bold text-inkSoft">
                {title}{" "}
                <span className="rounded-full border border-line px-2 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-widest">em breve</span>
              </h2>
              <p className="mt-1 font-sans text-sm leading-relaxed text-inkSoft">{description}</p>
            </div>
          )
        )}
      </div>
    </main>
  );
}
