"use client";

// O provedor da sala vive AQUI, no layout, e não na página: o Next preserva o
// layout entre rotas do mesmo segmento, então abrir /mesas/[id]/ficha/[x] não
// desmonta o canal de presença. Trocar de mesa (ou sair de /mesas/[id]) troca a
// key do provider e derruba o canal antigo, como deve ser.

import { use } from "react";
import { MesaSalaProvider } from "@/components/mesa/MesaSalaProvider";

export default function MesaLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <MesaSalaProvider key={id} mesaId={id}>
      {children}
    </MesaSalaProvider>
  );
}
