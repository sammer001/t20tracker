"use client";

// Aviso padrão das telas de mestre. O gate de verdade é a RLS (mesa_settings
// só aceita escrita de is_mesa_mestre, mesa_notes só do autor) — isto aqui é
// cortesia com quem digitou a URL, não segurança.

import Link from "next/link";

export function SoMestre({ mesaId, pronta }: { mesaId: string; pronta: boolean }) {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <p className="rounded-lg border border-line bg-surface2 px-3 py-2 text-sm text-inkSoft">
        {pronta
          ? "Esta é uma ferramenta do mestre da mesa."
          : "Carregando a mesa…"}
      </p>
      <Link href={`/mesas/${mesaId}`} className="mt-4 inline-block text-sm font-medium text-brand hover:underline">
        ← Voltar pra sala
      </Link>
    </main>
  );
}
