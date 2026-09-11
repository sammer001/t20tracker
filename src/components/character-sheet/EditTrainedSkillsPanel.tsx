"use client";

import { useState } from "react";
import { useCharacterStore, snapshotCreationState } from "../../store/character-store";
import { persistCreationState } from "../../lib/character/persistChoices";
import { SkillSelection } from "./SkillSelection";

// Reabre o passo "Seleção de Perícias" da criação por cima da ficha já
// salva, pra corrigir/ajustar perícias treinadas depois do fato (ex.:
// personagens salvos antes do fix de persistência — ver
// docs/herois-arton-problems.md — cujo creationState não tinha essas
// escolhas). Snapshot + restore no cancelar: os toggles do SkillSelection
// escrevem direto na store viva (mesma usada pela aba Perícias/dock de
// rolagem), então sem isso um "Cancelar" deixaria a marcação de treino
// desatualizada mesmo sem persistir nada no banco.
export function EditTrainedSkillsButton() {
  const [open, setOpen] = useState(false);
  const character = useCharacterStore((s) => s.character);
  const classTrainedSkills = useCharacterStore((s) => s.classTrainedSkills);
  const intTrainedSkills = useCharacterStore((s) => s.intTrainedSkills);
  const setTrainedSkills = useCharacterStore((s) => s.setTrainedSkills);

  const [snapshot, setSnapshot] = useState<{ classSkills: string[]; intSkills: string[] } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEditing() {
    setSnapshot({ classSkills: classTrainedSkills, intSkills: intTrainedSkills });
    setError(null);
    setOpen(true);
  }

  function cancel() {
    if (snapshot) setTrainedSkills(snapshot.classSkills, snapshot.intSkills);
    setOpen(false);
  }

  async function save() {
    if (!character) return;
    setSaving(true);
    setError(null);
    const { ok } = await persistCreationState(character.id, snapshotCreationState());
    setSaving(false);
    if (!ok) {
      setError("Não foi possível salvar as perícias.");
      return;
    }
    setOpen(false);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={startEditing}
        className="text-[11px] font-sans font-semibold text-brand hover:text-brandDark underline underline-offset-2"
      >
        Editar perícias treinadas
      </button>
    );
  }

  return (
    // z acima do FAB de escolhas pendentes (z-50), que flutuava sobre o painel
    <div className="fixed inset-0 z-[60] bg-canvas overflow-y-auto">
      <SkillSelection onConfirm={save} onBack={cancel} />
      {saving && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-surface border border-line rounded-lg px-4 py-2 text-sm font-sans text-inkSoft shadow-lg">
          Salvando…
        </div>
      )}
      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-surface border border-alert1 rounded-lg px-4 py-2 text-sm font-sans text-alert1 shadow-lg">
          {error}
        </div>
      )}
    </div>
  );
}
