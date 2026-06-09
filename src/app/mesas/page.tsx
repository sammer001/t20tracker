"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listMyMesas } from "@/lib/mesa/api";
import { CreateMesaForm } from "@/components/mesa/CreateMesaForm";
import { JoinMesaForm } from "@/components/mesa/JoinMesaForm";

type Mesa = { id: string; name: string; invite_code: string; status: string };

export default function MesasPage() {
  const [mesas, setMesas] = useState<Mesa[]>([]);

  useEffect(() => {
    listMyMesas().then((d) => setMesas(d as Mesa[])).catch(() => setMesas([]));
  }, []);

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-6 text-2xl font-bold">Minhas mesas</h1>

      <ul className="mb-8 flex flex-col gap-2">
        {mesas.map((m) => (
          <li key={m.id}>
            <Link href={`/mesas/${m.id}`} className="text-brand underline">
              {m.name}{m.status === "archived" ? " (arquivada)" : ""}
            </Link>
          </li>
        ))}
        {mesas.length === 0 && <li className="text-surface">Você ainda não está em nenhuma mesa.</li>}
      </ul>

      <div className="grid gap-8 sm:grid-cols-2">
        <CreateMesaForm />
        <JoinMesaForm />
      </div>
    </main>
  );
}
