import { Search } from "lucide-react";
import { botaoPrimario } from "@/components/ui/estilos";

// Formulário GET: a busca vira ?q= na URL (compartilhável, sem JS de cliente).
// `escondidos` carrega os filtros já ativos para que buscar não os apague.
export function CampoDeBusca({
  action,
  q,
  placeholder,
  escondidos = {},
}: {
  action: string;
  q?: string;
  placeholder: string;
  escondidos?: Record<string, string | undefined>;
}) {
  return (
    <form action={action} role="search" className="flex gap-2 rounded-2xl border border-line bg-surface p-2 focus-within:border-brand/50">
      <Search className="my-auto ml-2 h-4 w-4 shrink-0 text-inkSoft" aria-hidden />
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder={placeholder}
        aria-label="Buscar"
        className="min-w-0 flex-1 bg-transparent font-sans text-sm text-ink outline-none placeholder:text-inkSoft"
      />
      {Object.entries(escondidos).map(([nome, valor]) => valor && <input key={nome} type="hidden" name={nome} value={valor} />)}
      <button type="submit" className={botaoPrimario}>Buscar</button>
    </form>
  );
}
