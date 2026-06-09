"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createMesa } from "@/lib/mesa/api";
import { CreateMesaSchema } from "@/lib/mesa/schemas";

export function CreateMesaForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = CreateMesaSchema.safeParse({ name });
    if (!parsed.success) return setError("Nome inválido (1–80 caracteres).");
    try {
      const mesa = await createMesa(parsed.data.name);
      router.push(`/mesas/${mesa.id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <h2 className="font-semibold">Criar mesa</h2>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nome da mesa"
        className="rounded border border-surface bg-canvas p-2"
      />
      <button type="submit" className="rounded bg-brand p-2">Criar</button>
      {error && <p className="text-alert1">{error}</p>}
    </form>
  );
}
