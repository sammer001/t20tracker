"use client";

import { use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { setMesaStatus } from "@/lib/mesa/api";
import { RosterList } from "@/components/mesa/RosterList";
import { InviteCode } from "@/components/mesa/InviteCode";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { frasePresenca, resumirPresenca } from "@/lib/mesa/presence";

export default function MesaRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mesaId, mesa, roster, presencas, meuUserId, isMestre, recarregar, sair } = useMesaSala();
  const router = useRouter();

  // Sair da sala estando DENTRO dela precisa também tirar o jogador daqui: o
  // layout desta rota só declara a mesa ativa ao montar, então ficar na página
  // depois de sair deixaria a tela num limbo (na sala, mas fora dela).
  function sairEVoltar() {
    sair();
    router.push("/mesas");
  }

  // O layout declara a mesa ativa num efeito, então no primeiro render (ou ao
  // pular direto de uma mesa pra outra) o contexto ainda pode estar na anterior.
  // Melhor não mostrar o roster da mesa errada por um frame.
  const pronta = mesaId === id;

  const resumo = useMemo(
    () => resumirPresenca(roster.map((r) => r.user_id), presencas),
    [roster, presencas]
  );

  async function toggleArchive() {
    const nextStatus = mesa.status === "archived" ? "active" : "archived";
    try {
      await setMesaStatus(id, nextStatus);
    } finally {
      recarregar();
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-1 text-2xl font-bold">
        {mesa.nome ?? "Sala"}
        {mesa.status === "archived" ? " (arquivada)" : ""}
      </h1>
      <p className="mb-4 text-sm text-inkSoft">
        Enquanto esta aba estiver na mesa você aparece on-line pro grupo, mesmo
        navegando pelo resto do site.{" "}
        <button onClick={sairEVoltar} className="underline hover:text-brand">
          Sair da sala
        </button>
      </p>
      {isMestre && mesa.inviteCode && (
        <div className="mb-6">
          <InviteCode code={mesa.inviteCode} />
        </div>
      )}
      {isMestre && (
        <button
          onClick={toggleArchive}
          className="mb-6 rounded border border-surface px-3 py-1 text-sm"
        >
          {mesa.status === "archived" ? "Reabrir mesa" : "Arquivar mesa"}
        </button>
      )}
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-semibold">Participantes</h2>
        {/* aria-live: o mestre não precisa estar olhando pra lista pra saber
            que alguém entrou ou caiu no meio da sessão. */}
        <p className="text-sm text-inkSoft" aria-live="polite">
          {pronta ? frasePresenca(resumo) : "carregando…"}
        </p>
      </div>
      {pronta && (
        <RosterList
          roster={roster}
          presencas={presencas}
          isMestre={isMestre}
          meuUserId={meuUserId}
          mesaId={id}
        />
      )}
    </main>
  );
}
