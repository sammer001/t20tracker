// Template das páginas da Forja (homebrew) — visual completo, função futura.
export function ForjaPlaceholder({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      <span className="text-6xl" aria-hidden>{icon}</span>
      <p className="mt-6 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Comunidade · Forja</p>
      <h1 className="mt-1 font-serif text-3xl font-bold text-ink">{title}</h1>
      <p className="mt-3 max-w-md font-sans text-sm leading-relaxed text-inkSoft">{description}</p>
      <span className="mt-6 rounded-full border border-line bg-surface2 px-4 py-1.5 font-sans text-[10px] font-bold uppercase tracking-widest text-inkSoft">Em breve</span>
      <button type="button" disabled className="mt-4 cursor-not-allowed rounded-full bg-brand/40 px-6 py-3 font-sans text-sm font-bold text-surface">
        {title}
      </button>
    </main>
  );
}
