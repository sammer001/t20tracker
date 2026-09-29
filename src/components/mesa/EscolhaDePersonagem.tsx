"use client";

// Tela que o mestre antigo recebe ao perder o cargo (seção 4 da spec).
// Bloqueante de propósito: jogador sem personagem não tem lugar na mesa — não
// tem ficha pra abrir, não entra na iniciativa, não pega espólio. Melhor
// resolver isso na entrada do que deixar a pessoa clicando em coisas que não
// respondem.
//
// As três saídas da spec: escolher um personagem que já existe, criar um, ou
// dizer que veio só assistir.

import { useEffect, useState } from "react";
import Link from "next/link";
import { PrecarregarAssistente } from "@/components/character-sheet/CharacterSheetLoader";
import { registrarFalha } from "@/lib/log";

type Personagem = { id: string; name: string; level: number };

export function EscolhaDePersonagem({
  mesaId,
  nomeDaMesa,
  ocupado = false,
  onEscolher,
  onAssistir,
}: {
  mesaId: string;
  nomeDaMesa: string | null;
  ocupado?: boolean;
  onEscolher: (characterId: string) => void;
  onAssistir: () => void;
}) {
  const [personagens, setPersonagens] = useState<Personagem[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/characters")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("falha"))))
      .then((lista: Personagem[]) => setPersonagens(lista))
      .catch((e) => {
        registrarFalha("mesa/escolha: personagens", e);
        // Não passa a lista pra vazia: "você não tem personagens" seria mentira
        // quando o que houve foi falha de carregamento.
        setErro("Não deu pra carregar seus personagens. Recarregue a página pra tentar de novo.");
      });
  }, []);

  return (
    <main className="mx-auto max-w-lg p-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
        <div>
          <h1 className="font-serif text-xl font-bold text-ink">
            Você agora é jogador{nomeDaMesa ? ` em ${nomeDaMesa}` : ""}
          </h1>
          <p className="mt-1 text-sm text-inkSoft">
            O cargo de mestre passou pra outra pessoa. Escolha com qual personagem você vai
            jogar — dá pra trocar depois.
          </p>
        </div>

        {erro && (
          <p className="rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
            {erro}
          </p>
        )}

        {personagens === null ? (
          !erro && <p className="text-sm text-inkSoft">Carregando seus personagens…</p>
        ) : personagens.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {personagens.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => onEscolher(p.id)}
                  disabled={ocupado}
                  className="flex w-full items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2 text-left transition-colors hover:border-brand/40 disabled:opacity-50"
                >
                  <span className="font-medium text-ink">{p.name}</span>
                  <span className="text-sm text-inkSoft">nv {p.level}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <>
            {/* Sem personagem, criar é o próximo passo: o assistente já vai baixando. */}
            <PrecarregarAssistente />
            <p className="rounded-lg border border-dashed border-line p-3 text-sm text-inkSoft">
              Você ainda não tem personagens.
            </p>
          </>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
          {/* ?mesa: o wizard abre já sabendo a campanha — filtra o catálogo
              pelos livros dela e, ao salvar, volta pra cá com o personagem
              escolhido, sem passar por esta tela de novo. */}
          <Link
            href={`/personagens/criar?mesa=${mesaId}`}
            prefetch
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Criar personagem para esta campanha
          </Link>
          <button
            onClick={onAssistir}
            disabled={ocupado}
            className="rounded-lg border border-line px-3 py-2 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
          >
            Entrar como espectador
          </button>
        </div>
        <p className="text-xs text-inkSoft">
          Espectador acompanha a sala e o combate, mas não tem ficha, iniciativa nem direito a
          espólios. Escolher um personagem depois desfaz isso.
        </p>
      </div>
    </main>
  );
}
