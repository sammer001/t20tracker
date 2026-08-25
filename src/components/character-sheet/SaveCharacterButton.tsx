"use client";

import { useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { buildCreateCharacterPayload } from "./buildCreateCharacterPayload";

// Persiste o personagem inteiro (raça/classe/atributos + origem, devoção,
// sub-escolhas de classe, magias conhecidas e inventário/equipamento de
// criação) via POST /api/characters. O servidor carimba o userId pela
// sessão; sem login retorna 401 → orientamos o usuário a entrar. Mudanças
// feitas DEPOIS de salvar (nível, equipar/desequipar, PV/PM atuais) ainda
// não voltam ao banco sozinhas — falta o PATCH de autosave da ficha em jogo.
export function SaveCharacterButton() {
  const character = useCharacterStore((s) => s.character);
  const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);
  const origin = useCharacterStore((s) => s.origin);
  const classAbilitiesChoices = useCharacterStore((s) => s.classAbilitiesChoices);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const bonusSpellsLimit = useCharacterStore((s) => s.bonusSpellsLimit);
  const mainHandGrip = useCharacterStore((s) => s.mainHandGrip);
  const creationInventory = useCharacterStore((s) => s.creationInventory);
  const equippedItems = useCharacterStore((s) => s.equippedItems);
  const devotion = useCharacterStore((s) => s.devotion);
  const classTrainedSkills = useCharacterStore((s) => s.classTrainedSkills);
  const intTrainedSkills = useCharacterStore((s) => s.intTrainedSkills);
  const flexibleRacialBonuses = useCharacterStore((s) => s.flexibleRacialBonuses);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [msg, setMsg] = useState<string | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  async function onSave() {
    if (!character) return;
    setStatus("saving");
    setMsg(null);
    setNeedLogin(false);
    try {
      const payload = buildCreateCharacterPayload(character, resolvedChoices, {
        origin,
        classAbilitiesChoices,
        knownSpells,
        bonusSpellsLimit,
        mainHandGrip,
        creationInventory,
        equippedItems,
        devotion,
        classTrainedSkills,
        intTrainedSkills,
        flexibleRacialBonuses,
      });
      const res = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setStatus("error");
        setNeedLogin(true);
        setMsg("Faça login para salvar.");
        return;
      }
      if (!res.ok) {
        setStatus("error");
        setMsg("Não foi possível salvar.");
        return;
      }
      const saved = await res.json();
      setSavedId(saved.id);
      setStatus("saved");
      setMsg("Personagem salvo!");
    } catch {
      setStatus("error");
      setMsg("Erro de rede ao salvar.");
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={onSave}
        disabled={status === "saving" || status === "saved" || !character}
        className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-surface transition-all hover:bg-brandDark disabled:opacity-50"
      >
        {status === "saving" ? "Salvando..." : status === "saved" ? "Salvo ✓" : "Salvar personagem"}
      </button>
      {msg && (
        <p className={`text-xs ${status === "error" ? "text-alert1" : "text-ok"}`}>
          {msg}{" "}
          {needLogin && (
            <a href="/login" className="underline">
              Entrar
            </a>
          )}
          {status === "saved" && savedId && (
            <>
              <a href={`/personagens/${savedId}`} className="underline">
                Ver ficha
              </a>{" "}
              ·{" "}
              <a href="/mesas" className="underline">
                Ir às mesas
              </a>
            </>
          )}
        </p>
      )}
    </div>
  );
}
