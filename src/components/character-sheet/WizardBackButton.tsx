"use client";

// Botão "Voltar" visível só no mobile, onde o trilho de etapas concluídas
// (CreationRail) vira uma faixa de bolinhas pequenas sem texto e passa
// despercebido. No desktop a sidebar com labels já resolve a descoberta.
export function WizardBackButton({
  onBack,
  label = "← Voltar",
}: {
  onBack?: () => void;
  // Fora do wizard (edição de atributos por cima da ficha salva) a mesma ação
  // é "Cancelar" — dois rótulos para a mesma coisa na mesma tela confundem.
  label?: string;
}) {
  if (!onBack) return null;
  return (
    <button
      type="button"
      onClick={onBack}
      className="md:hidden shrink-0 py-3 px-4 rounded-xl border border-line text-inkSoft font-sans text-sm font-semibold hover:text-ink hover:border-ink active:scale-[0.99] transition-all"
    >
      {label}
    </button>
  );
}
