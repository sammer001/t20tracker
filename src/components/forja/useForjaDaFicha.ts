"use client";

// ============================================================
// useForjaDaFicha — o estado da Forja para a ficha aberta
// ============================================================
// Três partes da ficha leem isto ao mesmo tempo (Extras, mochila e o detalhe
// do item). Um cache por herói faz a busca acontecer uma vez só, e todos os
// leitores veem a mesma resposta. `recarregar` é para depois de uma ação que
// muda o que a Forja diz (ex.: voltar do editor com uma versão nova).
//
// A Forja é acessória na ficha: se a busca falhar, a ficha continua inteira —
// as cópias já estão nela. Só somem a lista para adicionar, os selos e o aviso
// de versão nova.

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useCharacterStore } from "@/store/character-store";
import { carregarForjaDaFicha } from "@/lib/forja/api";
import { FORJA_VAZIA, type ForjaDaFicha } from "@/lib/forja/naFicha";
import { registrarFalha } from "@/lib/log";

export interface EstadoDaForja {
  status: "carregando" | "pronto" | "erro";
  dados: ForjaDaFicha;
}

interface Entrada {
  estado: EstadoDaForja;
  buscando: boolean;
  ouvintes: Set<() => void>;
}

const CARREGANDO: EstadoDaForja = { status: "carregando", dados: FORJA_VAZIA };
const cache = new Map<string, Entrada>();

function entrada(chave: string): Entrada {
  let e = cache.get(chave);
  if (!e) {
    e = { estado: CARREGANDO, buscando: false, ouvintes: new Set() };
    cache.set(chave, e);
  }
  return e;
}

function publicar(e: Entrada, estado: EstadoDaForja) {
  e.estado = estado;
  for (const ouvir of e.ouvintes) ouvir();
}

function buscar(chave: string, characterId: string | null) {
  const e = entrada(chave);
  if (e.buscando) return;
  e.buscando = true;
  carregarForjaDaFicha(characterId)
    .then((dados) => publicar(e, { status: "pronto", dados }))
    .catch((erro) => {
      registrarFalha("ficha: carregar Forja", erro, { characterId });
      publicar(e, { status: "erro", dados: FORJA_VAZIA });
    })
    .finally(() => {
      e.buscando = false;
    });
}

export function useForjaDaFicha(): EstadoDaForja & { recarregar: () => void } {
  const character = useCharacterStore((s) => s.character);
  const isPersisted = useCharacterStore((s) => s.isPersisted);
  // Ficha ainda não salva (assistente de criação) não está em mesa nenhuma:
  // só as criações de quem está montando o herói importam.
  const characterId = isPersisted ? character?.id ?? null : null;
  const chave = characterId ?? "rascunho";

  const estado = useSyncExternalStore(
    useCallback(
      (ouvir: () => void) => {
        const e = entrada(chave);
        e.ouvintes.add(ouvir);
        return () => e.ouvintes.delete(ouvir);
      },
      [chave]
    ),
    () => entrada(chave).estado,
    () => CARREGANDO
  );

  useEffect(() => {
    if (entrada(chave).estado === CARREGANDO) buscar(chave, characterId);
  }, [chave, characterId]);

  const recarregar = useCallback(() => {
    buscar(chave, characterId);
  }, [chave, characterId]);

  return { ...estado, recarregar };
}
