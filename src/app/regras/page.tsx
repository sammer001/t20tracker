import Link from "next/link";
import { ArrowRight, Dna, Shield, BookOpen, type LucideIcon } from "lucide-react";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { pagina } from "@/components/ui/estilos";

const SECTIONS: { href: string; Icon: LucideIcon; title: string; description: string; ready: boolean }[] = [
  { href: "/regras/racas",   Icon: Dna,      title: "Raças",         description: "As heranças de Arton: bônus, história e identidade de cada povo.", ready: true },
  { href: "/regras/classes", Icon: Shield,   title: "Classes",       description: "Livro Básico e Heróis de Arton — PV, PM e perícias de cada uma.", ready: true },
  { href: "/regras",         Icon: BookOpen, title: "Regras Gerais", description: "Testes, combate, condições e magia. Em construção.", ready: false },
];

export default function RegrasPage() {
  return (
    <main className={pagina}>
      <CabecalhoDePagina
        sobretitulo="Regras"
        titulo="O sistema, explicado"
        descricao="Consulta rápida do que entra na ficha: raças, classes e, em breve, as regras gerais."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {SECTIONS.map(({ href, Icon, title, description, ready }) =>
          ready ? (
            <Link key={title} href={href} className="group flex flex-col rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-brand/50">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas">
                <Icon className="h-5 w-5 text-brand" strokeWidth={1.5} aria-hidden />
              </div>
              <h2 className="mt-4 font-serif text-xl font-bold text-ink">{title}</h2>
              <p className="mt-1 font-sans text-sm leading-relaxed text-inkSoft">{description}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-5 font-sans text-sm font-semibold text-brand">
                Consultar
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          ) : (
            <div key={title} className="rounded-2xl border border-dashed border-line p-6">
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
