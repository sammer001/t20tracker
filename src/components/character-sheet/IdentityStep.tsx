"use client";

import { useCharacterStore } from "../../store/character-store";
import { CabecalhoDoPasso, PassoDoWizard, RodapeDoPasso } from "./passo/PassoDoWizard";

export function IdentityStep({ onConfirm }: { onConfirm: () => void }) {
  const draftName = useCharacterStore((s) => s.draftName);
  const setDraftName = useCharacterStore((s) => s.setDraftName);
  const ok = draftName.trim().length > 0;

  return (
    <PassoDoWizard
      cabecalho={
        <CabecalhoDoPasso
          sobretitulo="Criação · Nome"
          titulo="Como se chama seu herói?"
          resumo="Dá pra mudar depois, na ficha. Os próximos passos montam raça, classe e o resto."
        />
      }
      rodape={
        <RodapeDoPasso
          ajuda="Dê um nome para continuar"
          confirmar={{ rotulo: "Continuar →", desabilitado: !ok, onConfirm }}
        />
      }
    >
      <label className="block max-w-xl">
        <span className="font-sans text-xs font-semibold uppercase tracking-wide text-inkSoft">Nome do herói</span>
        {/* O nome aparece na fonte da marca, como vai ficar na ficha; o
            placeholder fica em sans (em maiúsculas da Tormenta20x ele virava
            "EX: ALDRIC IRONSTONE"). */}
        <input
          type="text"
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          placeholder="Ex: Aldric Ironstone"
          autoFocus
          onKeyDown={(e) => {
            if (e.key === "Enter" && ok) onConfirm();
          }}
          className="mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3.5 font-serif text-2xl text-ink transition-colors placeholder:font-sans placeholder:text-base placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
      </label>
    </PassoDoWizard>
  );
}
