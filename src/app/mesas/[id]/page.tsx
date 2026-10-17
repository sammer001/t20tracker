"use client";

import { use, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CardDoJogador } from "@/components/mesa/CardDoJogador";
import { FerramentasDoMestre } from "@/components/mesa/FerramentasDoMestre";
import Link from "next/link";
import { PrecarregarAssistente } from "@/components/character-sheet/CharacterSheetLoader";
import { Coins, Flame, Store, Swords } from "lucide-react";
import { InviteCode } from "@/components/mesa/InviteCode";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { frasePresenca, resumirPresenca } from "@/lib/mesa/presence";
import { definirVitais, escolherMeuPersonagem, virarEspectador, type RosterRow } from "@/lib/mesa/api";
import { EscolhaDePersonagem } from "@/components/mesa/EscolhaDePersonagem";
import { useAvisoDaMesa } from "@/hooks/useMesaAoVivo";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { avisoDeErro, botaoSecundarioPequeno, paginaEstreita } from "@/components/ui/estilos";

export default function MesaRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const {
    mesaId,
    mesa,
    roster,
    presencas,
    meuUserId,
    isMestre,
    temEspolios,
    temIniciativa,
    temLoja,
    precisaEscolher,
    sair,
    recarregar,
  } = useMesaSala();
  const [ajustando, setAjustando] = useState(false);
  const [erroVitais, setErroVitais] = useState<string | null>(null);
  const avisarVitais = useAvisoDaMesa(mesaId === id ? id : null, "vitais", recarregar);

  // Ajuste de PV/PM: o banco decide o clamp e quem pode (definir_vitais), a
  // sala só pede. Depois recarrega o roster pra todo mundo ver o mesmo número
  // — inclusive quem alterou.
  async function ajustarVitais(
    linha: RosterRow,
    vitais: { current_hp?: number; current_pm?: number }
  ) {
    if (!linha.character_id) return;
    setErroVitais(null);
    setAjustando(true);
    try {
      await definirVitais(linha.character_id, vitais);
      recarregar();
      avisarVitais(); // o PV do colega cai na tela de todo mundo, não só na minha

    } catch (e) {
      setErroVitais(
        String((e as Error).message).includes("sem_permissao")
          ? "Só o dono da ficha ou o mestre da mesa ajusta os vitais."
          : (e as Error).message
      );
    } finally {
      setAjustando(false);
    }
  }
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

  // Espectador que mudou de ideia: fora da tela bloqueante (que só aparece
  // pra quem ainda não decidiu), não havia caminho nenhum de volta pra jogar.
  const minhaLinha = roster.find((r) => r.user_id === meuUserId);
  const semPersonagem = !!minhaLinha && !isMestre && !minhaLinha.character_id;

  const resumo = useMemo(
    () => resumirPresenca(roster.map((r) => r.user_id), presencas),
    [roster, presencas]
  );

  // Perdeu o cargo e ainda não escolheu com quem jogar: a sala inteira espera.
  // Jogador sem personagem não tem ficha pra abrir, não entra na iniciativa e
  // não pega espólio — deixar entrar só adianta a frustração.
  if (pronta && precisaEscolher) {
    return (
      <EscolhaDePersonagem
        mesaId={id}
        nomeDaMesa={mesa.nome}
        ocupado={ajustando}
        onEscolher={async (characterId) => {
          setAjustando(true);
          try {
            await escolherMeuPersonagem(id, characterId);
            recarregar();
          } catch (e) {
            setErroVitais((e as Error).message);
          } finally {
            setAjustando(false);
          }
        }}
        onAssistir={async () => {
          setAjustando(true);
          try {
            await virarEspectador(id);
            recarregar();
          } catch (e) {
            setErroVitais((e as Error).message);
          } finally {
            setAjustando(false);
          }
        }}
      />
    );
  }

  return (
    <main className={paginaEstreita}>
      <CabecalhoDePagina
        voltar={{ href: "/mesas", rotulo: "Campanhas" }}
        sobretitulo={mesa.status === "archived" ? "Campanha · arquivada" : "Campanha"}
        titulo={mesa.nome ?? "Sala"}
        descricao="Enquanto esta aba estiver na mesa você aparece on-line pro grupo, mesmo navegando pelo resto do site."
        acoes={
          <button type="button" onClick={sairEVoltar} className={botaoSecundarioPequeno}>
            Sair da sala
          </button>
        }
      />
      {isMestre && mesa.inviteCode && (
        <div className="mb-8">
          <InviteCode code={mesa.inviteCode} />
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-serif text-xl font-bold text-ink">Participantes</h2>
        {/* aria-live: o mestre não precisa estar olhando pra lista pra saber
            que alguém entrou ou caiu no meio da sessão. */}
        <p className="text-sm text-inkSoft" aria-live="polite">
          {pronta ? frasePresenca(resumo) : "carregando…"}
        </p>
      </div>
      {erroVitais && (
        <p className={`mb-3 ${avisoDeErro}`}>
          {erroVitais}
        </p>
      )}

      {/* Desktop: grade de dois. Mobile: um card embaixo do outro.
          A spec pedia rolagem horizontal no mobile, e era pior de usar: o card
          do mestre ocupava a linha inteira e empurrava o primeiro jogador pra
          fora da tela, então metade do grupo ficava escondida atrás de um
          gesto que nada anunciava. Empilhar mostra todo mundo de uma vez. */}
      {pronta && (
        <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
          {roster.map((linha) => (
            <div key={linha.user_id} className="min-w-0">
              <CardDoJogador
                linha={linha}
                presencas={presencas}
                isMestre={isMestre}
                meuUserId={meuUserId}
                mesaId={id}
                ocupado={ajustando}
                onAjustarVitais={ajustarVitais}
              />
            </div>
          ))}
        </div>
      )}
      {pronta && semPersonagem && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 font-sans text-sm text-inkSoft">
          Você está acompanhando esta mesa sem herói.{" "}
          <PrecarregarAssistente />
          <Link href={`/herois/criar?mesa=${id}`} prefetch className="text-brand hover:underline">
            Criar um para esta campanha
          </Link>{" "}
          — o catálogo já vem com os livros que o mestre liberou.
        </p>
      )}

      {/* O baú do mestre tem cartão próprio na bancada; o jogador só vê o
          atalho quando existe algo liberado pra ele. */}
      {pronta && !isMestre && temEspolios && (
        <Link
          href={`/mesas/${id}/loot`}
          className="mt-8 flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand/50"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-accentGold">
            <Coins className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-serif font-bold text-ink">Espólios</span>
            <span className="block font-sans text-sm text-inkSoft">O mestre liberou algo pro grupo.</span>
          </span>
        </Link>
      )}
      {pronta && !isMestre && temLoja && (
        <Link
          href={`/mesas/${id}/loja`}
          className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand/50"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-accentGold">
            <Store className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-serif font-bold text-ink">Loja aberta</span>
            <span className="block font-sans text-sm text-inkSoft">Comprar e vender com o seu dinheiro.</span>
          </span>
        </Link>
      )}
      {/* Combate rolando: o atalho vale pra mesa inteira, mestre incluído — é
          a tela que todo mundo fica olhando durante a luta. */}
      {pronta && temIniciativa && (
        <Link
          href={`/mesas/${id}/iniciativa`}
          className="mt-8 flex items-center gap-3 rounded-2xl border border-brand/40 bg-brand/5 p-4 transition-colors hover:border-brand"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface text-brand">
            <Swords className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-serif font-bold text-ink">Combate em andamento</span>
            <span className="block font-sans text-sm text-inkSoft">Ver a ordem de turno.</span>
          </span>
        </Link>
      )}
      {/* A Forja da campanha é do grupo todo: o jogador propõe e vê o que vale
          na mesa. O mestre chega por ela pela bancada. */}
      {pronta && !isMestre && (
        <Link
          href={`/mesas/${id}/forja`}
          className="mt-3 flex items-center gap-3 rounded-xl border border-line bg-surface p-3 transition-shadow hover:shadow-md"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface2 text-brand">
            <Flame className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-medium text-ink">Forja da campanha</span>
            <span className="block text-sm text-inkSoft">Homebrew da mesa — proponha o que você forjou.</span>
          </span>
        </Link>
      )}
      {pronta && isMestre && <FerramentasDoMestre mesaId={id} />}
    </main>
  );
}
