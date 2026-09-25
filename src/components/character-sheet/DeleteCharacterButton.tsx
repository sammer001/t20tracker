"use client";

// Botão de deletar personagem — usado na lista "Meus Personagens" (ícone,
// dentro de cada card) e na ficha /personagens/[id] (botão com rótulo).
// Confirmação nativa (window.confirm): ação destrutiva rara, um modal
// próprio pra isso seria complexidade sem ganho de usabilidade real.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { registrarFalha } from "../../lib/log";

export function DeleteCharacterButton({
  characterId,
  characterName,
  variant = "icon",
  redirectTo,
}: {
  characterId: string;
  characterName: string;
  variant?: "icon" | "full";
  // Só recebe uma URL (não uma função) porque este componente também é
  // renderizado a partir de Server Components — função não atravessa
  // a fronteira server/client como prop.
  redirectTo?: string;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function onDelete(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`Deletar "${characterName}"? Essa ação não pode ser desfeita.`)) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/characters/${characterId}`, { method: "DELETE" });
      if (!res.ok) {
        alert("Não foi possível deletar o personagem.");
        setDeleting(false);
        return;
      }
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    } catch (e) {
      registrarFalha("ficha: deletar", e);
      alert("Erro de rede ao deletar.");
      setDeleting(false);
    }
  }

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={onDelete}
        disabled={deleting}
        className="flex items-center gap-1.5 rounded-lg border border-alert2/40 px-3 py-2 font-sans text-sm font-semibold text-alert2 transition-colors hover:bg-alert2/10 disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" strokeWidth={2} aria-hidden />
        {deleting ? "Deletando..." : "Deletar personagem"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onDelete}
      disabled={deleting}
      aria-label={`Deletar ${characterName}`}
      title="Deletar personagem"
      className="rounded-lg border border-line bg-surface p-1.5 text-inkSoft transition-colors hover:border-alert2/40 hover:text-alert2 disabled:opacity-50"
    >
      <Trash2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
    </button>
  );
}
