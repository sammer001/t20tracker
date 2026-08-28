"use client";

import { use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { RosterList } from "@/components/mesa/RosterList";
import { FerramentasDoMestre } from "@/components/mesa/FerramentasDoMestre";
import Link from "next/link";
import { Coins, Swords } from "lucide-react";
import { InviteCode } from "@/components/mesa/InviteCode";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { frasePresenca, resumirPresenca } from "@/lib/mesa/presence";

export default function MesaRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mesaId, mesa, roster, presencas, meuUserId, isMestre, temEspolios, temIniciativa, sair } =
    useMesaSala();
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
      {/* O baú do mestre tem cartão próprio na bancada; o jogador só vê o
          atalho quando existe algo liberado pra ele. */}
      {pronta && !isMestre && temEspolios && (
        <Link
          href={`/mesas/${id}/loot`}
          className="mt-6 flex items-center gap-3 rounded-xl border border-line bg-surface p-3 transition-shadow hover:shadow-md"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface2 text-accentGold">
            <Coins className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-medium text-ink">Espólios</span>
            <span className="block text-sm text-inkSoft">O mestre liberou algo pro grupo.</span>
          </span>
        </Link>
      )}
      {/* Combate rolando: o atalho vale pra mesa inteira, mestre incluído — é
          a tela que todo mundo fica olhando durante a luta. */}
      {pronta && temIniciativa && (
        <Link
          href={`/mesas/${id}/iniciativa`}
          className="mt-3 flex items-center gap-3 rounded-xl border border-brand/30 bg-brand/5 p-3 transition-shadow hover:shadow-md"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface2 text-brand">
            <Swords className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-medium text-ink">Combate em andamento</span>
            <span className="block text-sm text-inkSoft">Ver a ordem de turno.</span>
          </span>
        </Link>
      )}
      {pronta && isMestre && <FerramentasDoMestre mesaId={id} />}
    </main>
  );
}
