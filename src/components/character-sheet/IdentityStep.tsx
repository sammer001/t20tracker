"use client";

import { useCharacterStore } from "../../store/character-store";

export function IdentityStep({ onConfirm }: { onConfirm: () => void }) {
  const draftName = useCharacterStore((s) => s.draftName);
  const setDraftName = useCharacterStore((s) => s.setDraftName);
  const ok = draftName.trim().length > 0;

  return (
    <div className="h-screen flex flex-col items-center justify-center px-6 bg-canvas">
      <div className="w-full max-w-md text-center">
        <h2 className="text-3xl font-bold text-brand font-serif mb-1">Tormenta20</h2>
        <p className="text-inkSoft font-sans text-sm mb-8">Como se chama seu herói?</p>
        <input
          type="text"
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          placeholder="Ex: Aldric Ironstone"
          autoFocus
          onKeyDown={(e) => { if (e.key === "Enter" && ok) onConfirm(); }}
          className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg px-4 py-3 font-serif text-center focus:border-brand focus:outline-none transition-colors mb-6"
        />
        <button
          type="button"
          onClick={onConfirm}
          disabled={!ok}
          className="w-full py-3 bg-brand text-surface font-bold rounded-xl font-serif tracking-wide transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-brandDark"
        >
          Continuar →
        </button>
      </div>
    </div>
  );
}
