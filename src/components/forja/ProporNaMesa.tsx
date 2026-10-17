"use client";

// Propor uma criação a uma das minhas mesas, direto da Minha Forja. É o mesmo
// RPC da tela da campanha (forja_propor): se eu for o mestre daquela mesa, já
// entra aprovada.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { proporNaMesa } from "@/lib/forja/api";
import { mensagemDoErroDaForja } from "@/lib/forja/mesa";
import { registrarFalha } from "@/lib/log";

export function ProporNaMesa({ homebrewId, mesas }: { homebrewId: string; mesas: { id: string; name: string }[] }) {
  const router = useRouter();
  const [mesaId, setMesaId] = useState(mesas[0]?.id ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  if (mesas.length === 0) return null;

  async function propor() {
    setOcupado(true);
    setAviso(null);
    try {
      const status = await proporNaMesa(mesaId, homebrewId);
      setAviso(status === "aprovado" ? "Adicionado — você é o mestre dessa mesa." : "Proposto — agora é com o mestre.");
      router.refresh();
    } catch (e) {
      registrarFalha("forja: propor", e, { mesaId, homebrewId });
      setAviso(mensagemDoErroDaForja(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <select
        aria-label="Mesa para propor"
        className="min-h-9 rounded-lg border border-line bg-canvas px-2 text-xs text-ink"
        value={mesaId}
        onChange={(e) => setMesaId(e.target.value)}
      >
        {mesas.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
      <button
        type="button"
        disabled={ocupado || !mesaId}
        onClick={propor}
        className="min-h-9 rounded-lg border border-brand/40 px-3 text-xs font-semibold text-brand transition-colors hover:bg-brand/10 disabled:opacity-50"
      >
        Propor à mesa
      </button>
      {aviso && <span className="text-xs text-inkSoft">{aviso}</span>}
    </div>
  );
}
