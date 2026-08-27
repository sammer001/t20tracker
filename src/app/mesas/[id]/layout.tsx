"use client";

// Este layout não liga mais o canal de presença — ele só declara "esta aba
// está nesta mesa". Quem mantém o canal é o MesaSalaProvider do layout raiz,
// que sobrevive a qualquer navegação; assim ler uma regra ou abrir a ficha pelo
// menu não faz o jogador piscar como off-line pro grupo.

import { use, useEffect } from "react";
import { useMesaAtivaStore } from "@/store/mesa-ativa-store";

export default function MesaLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const entrar = useMesaAtivaStore((s) => s.entrar);

  useEffect(() => {
    entrar(id);
  }, [id, entrar]);

  return <>{children}</>;
}
