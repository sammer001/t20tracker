"use client";

import { useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { buildCreateCharacterPayload } from "./buildCreateCharacterPayload";

// Persiste o esqueleto do personagem (nome/raça/classe/atributos/nível) via
// POST /api/characters. O servidor carimba o userId pela sessão; sem login
// retorna 401 → orientamos o usuário a entrar. A ficha rica (perícias,
// equipamento, magias) ainda não é persistida — fica para a fatia completa.
export function SaveCharacterButton() {
  const character = useCharacterStore((s) => s.character);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [msg, setMsg] = useState<string | null>(null);
  const [needLogin, setNeedLogin] = useState(false);

  async function onSave() {
    if (!character) return;
    setStatus("saving");
    setMsg(null);
    setNeedLogin(false);
    try {
      const res = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCreateCharacterPayload(character)),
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
          {status === "saved" && (
            <a href="/mesas" className="underline">
              Ir às mesas
            </a>
          )}
        </p>
      )}
    </div>
  );
}
