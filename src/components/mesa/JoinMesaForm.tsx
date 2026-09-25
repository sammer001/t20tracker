"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { joinMesa } from "@/lib/mesa/api";
import { JoinMesaSchema } from "@/lib/mesa/schemas";
import { registrarFalha } from "@/lib/log";

type Character = { id: string; name: string; level: number };

export function JoinMesaForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [characters, setCharacters] = useState<Character[]>([]);
  const [characterId, setCharacterId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/characters")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Character[]) => {
        setCharacters(data);
        if (data[0]) setCharacterId(data[0].id);
      })
      .catch((e) => {
        registrarFalha("mesa/entrar: personagens", e);
        setCharacters([]);
      });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = JoinMesaSchema.safeParse({ code: code.toUpperCase(), characterId });
    if (!parsed.success) return setError("Código (6 caracteres) e personagem são obrigatórios.");
    try {
      const m = await joinMesa(parsed.data.code, parsed.data.characterId);
      router.push(`/mesas/${m.mesa_id}`);
    } catch (err) {
      const msg = (err as Error).message;
      setError(
        msg.includes("invalid_code") ? "Código inválido." :
        msg.includes("mesa_archived") ? "Esta mesa está arquivada." :
        msg.includes("character_not_owned") ? "Esse personagem não é seu." :
        msg
      );
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <h2 className="font-semibold">Entrar em uma mesa</h2>
      <input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Código de convite"
        maxLength={6}
        className="rounded border border-surface bg-canvas p-2 uppercase"
      />
      <select
        value={characterId}
        onChange={(e) => setCharacterId(e.target.value)}
        className="rounded border border-surface bg-canvas p-2"
      >
        {characters.length === 0 && <option value="">Sem personagens</option>}
        {characters.map((c) => (
          <option key={c.id} value={c.id}>{c.name} (nv {c.level})</option>
        ))}
      </select>
      <button type="submit" disabled={!characterId} className="rounded bg-brand p-2 disabled:opacity-50">
        Entrar
      </button>
      {error && <p className="text-alert1">{error}</p>}
    </form>
  );
}
