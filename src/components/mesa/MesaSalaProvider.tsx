"use client";

// ============================================================
// CONTEXTO DA SALA — presença, roster e dados da mesa ativa
// ============================================================
// Mora no LAYOUT RAIZ, não na página da mesa. O alvo do canal vem do store de
// mesa ativa (sessionStorage), então a presença sobrevive a qualquer navegação
// dentro do app: abrir a própria ficha pelo menu, consultar uma regra no meio
// da sessão, voltar. Sai do ar quando o jogador clica em "sair da sala", troca
// de mesa, fecha a aba ou deixa de ser membro.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  getMesaConfig,
  getRoster,
  listLootContainers,
  listEntradasDeIniciativa,
  listLojas,
  listLootItems,
  listMyMesas,
  type RosterRow,
} from "@/lib/mesa/api";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useMesaPresence, type PresentUser } from "@/hooks/useMesaPresence";
import { useMesaAtivaStore } from "@/store/mesa-ativa-store";
import { ehErroDeNaoMembro } from "@/lib/mesa/mesaAtiva";
import type { Presenca } from "@/lib/mesa/presence";
import { CONFIG_PADRAO, ausenteAposMs, type MesaConfig } from "@/lib/mesa/settings";
import { bauVisivelPara } from "@/lib/mesa/loot";
import { papelNaMesa, precisaEscolherPersonagem, type PapelNaMesa } from "@/lib/mesa/papel";
import { registrarFalha } from "@/lib/log";

type DadosMesa = { nome: string | null; inviteCode: string | null; status: string | null };

export type MesaSala = {
  /** null = esta aba não está em mesa nenhuma. */
  mesaId: string | null;
  mesa: DadosMesa;
  roster: RosterRow[];
  presencas: Map<string, Presenca>;
  meuUserId: string | null;
  isMestre: boolean;
  /** Regras da mesa; padrão enquanto carrega ou se a leitura falhar. */
  config: MesaConfig;
  /** Há baú com algo dentro pra este usuário — decide se a sala mostra o atalho. */
  temEspolios: boolean;
  /** Há combate em andamento — a sala mostra o atalho da ordem de turno. */
  temIniciativa: boolean;
  /** Há loja ABERTA — o atalho da sala não anuncia loja que o mestre ainda monta. */
  temLoja: boolean;
  /** Papel de quem está olhando: conduz, joga, assiste ou precisa escolher. */
  papel: PapelNaMesa;
  /** Mestre antigo recém-rebaixado: a sala para tudo e pergunta. */
  precisaEscolher: boolean;
  recarregar: () => void;
  sair: () => void;
};

const SEM_MESA: DadosMesa = { nome: null, inviteCode: null, status: null };

// Exportado para o playground de /dev conseguir montar as telas de mestre com
// dados de mentira, sem Supabase de pé. O app usa sempre o provider abaixo.
export const MesaSalaContext = createContext<MesaSala | null>(null);

export function useMesaSala(): MesaSala {
  const ctx = useContext(MesaSalaContext);
  if (!ctx) throw new Error("useMesaSala precisa estar dentro de <MesaSalaProvider>");
  return ctx;
}

export function MesaSalaProvider({ children }: { children: React.ReactNode }) {
  const mesaAtiva = useMesaAtivaStore((s) => s.mesa);
  const hidratar = useMesaAtivaStore((s) => s.hidratar);
  const definirNome = useMesaAtivaStore((s) => s.definirNome);
  const sair = useMesaAtivaStore((s) => s.sair);
  const mesaId = mesaAtiva?.id ?? null;

  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [mesa, setMesa] = useState<DadosMesa>(SEM_MESA);
  const [config, setConfig] = useState<MesaConfig>(CONFIG_PADRAO);
  const [temEspolios, setTemEspolios] = useState(false);
  const [temIniciativa, setTemIniciativa] = useState(false);
  const [temLoja, setTemLoja] = useState(false);
  const [rosterCarregado, setRosterCarregado] = useState(false);
  const [meuUserId, setMeuUserId] = useState<string | null>(null);
  const [nomeFallback, setNomeFallback] = useState("Jogador");

  useEffect(() => {
    hidratar();
  }, [hidratar]);

  const carregar = useCallback(() => {
    if (!mesaId) {
      setRoster([]);
      setMesa(SEM_MESA);
      setConfig(CONFIG_PADRAO);
      setTemEspolios(false);
      setTemIniciativa(false);
      setTemLoja(false);
      return;
    }
    getRoster(mesaId)
      .then((linhas) => {
        setRoster(linhas);
        setRosterCarregado(true);
      })
      .catch((erro) => {
        // Fui removido da mesa: some da sala em vez de ficar fantasma no canal.
        // Qualquer outra falha (rede, Supabase fora do ar) é passageira —
        // mantém o último roster conhecido e continua na mesa.
        if (!ehErroDeNaoMembro(erro)) return;
        setRoster([]);
        sair();
      });
    listMyMesas()
      .then((ms) => {
        const minha = (ms as Array<{ id: string; name: string; invite_code: string; status: string }>).find(
          (m) => m.id === mesaId
        );
        setMesa({
          nome: minha?.name ?? null,
          inviteCode: minha?.invite_code ?? null,
          status: minha?.status ?? null,
        });
        if (minha?.name) definirNome(minha.name);
      })
      .catch((e) => {
        registrarFalha("sala: mesa", e);
        setMesa(SEM_MESA);
      });
    // Falhou? Segue no padrão: sem regra de presença a sala não fica.
    getMesaConfig(mesaId)
      .then(setConfig)
      .catch((e) => {
        registrarFalha("sala: config", e);
        setConfig(CONFIG_PADRAO);
      });
    // A RLS já esconde do jogador o baú não liberado; bauVisivelPara — a mesma
    // função da tela de espólios — ainda tira da conta o baú vazio, pra sala
    // não anunciar um atalho que leva a lugar nenhum.
    listLootContainers(mesaId)
      .then(async (baus) => {
        if (baus.length === 0) return false;
        const linhas = await listLootItems(baus.map((b) => b.id));
        return baus.some((b) =>
          bauVisivelPara(b, linhas.filter((i) => i.container_id === b.id), false)
        );
      })
      .then(setTemEspolios)
      .catch((e) => {
        registrarFalha("sala: espólios", e);
        setTemEspolios(false);
      });
    listEntradasDeIniciativa(mesaId)
      .then((entradas) => setTemIniciativa(entradas.length > 0))
      .catch((e) => {
        registrarFalha("sala: iniciativa", e);
        setTemIniciativa(false);
      });
    // Só loja ABERTA vira atalho: a RLS entrega as fechadas ao mestre, e
    // anunciar na sala uma loja que ele ainda está montando seria vazar o
    // preparo da sessão pra ele mesmo — e nada pro jogador.
    listLojas(mesaId)
      .then((ls) => setTemLoja(ls.some((l) => l.aberta)))
      .catch((e) => {
        registrarFalha("sala: loja", e);
        setTemLoja(false);
      });
  }, [mesaId, sair, definirNome]);

  // Busca ao montar (e de novo quando `carregar` muda — outra mesa). O lint
  // acusa porque carregar() liga o "carregando" de forma síncrona; é fetch em
  // efeito, que a regra não distingue de estado derivado (triagem da
  // auditoria, item 4.9).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [carregar]);

  // Quem sou eu: uma vez só. O nome de exibição vem do roster quando ele chega,
  // mas a identidade não depende dele — senão cada refresh da lista dispararia
  // outro getUser() e reassinaria o canal de presença.
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getUser().then(({ data, error }) => {
      if (data.user) {
        setMeuUserId(data.user.id);
        setNomeFallback((data.user.email ?? "Jogador").split("@")[0]);
        return;
      }
      // Sem sessão (deslogou noutra aba, token expirou de vez): larga a mesa,
      // senão a barra ficaria anunciando uma sala em que não se pode entrar.
      // Só quando a resposta é confiável — erro de rede não decide isso.
      if (!error) sair();
    });
  }, [sair]);

  const me = useMemo<PresentUser | null>(() => {
    if (!meuUserId) return null;
    const noRoster = roster.find((r) => r.user_id === meuUserId);
    return { user_id: meuUserId, display_name: noRoster?.display_name ?? nomeFallback };
  }, [meuUserId, nomeFallback, roster]);

  const presencas = useMesaPresence(mesaId, me, ausenteAposMs(config));

  // Alguém entrou na mesa com a sala já aberta: aparece na presença antes de
  // aparecer no roster. Recarrega uma vez por id desconhecido — sem isso o
  // recém-chegado ficaria invisível até o F5 de todo mundo.
  const desconhecidosVistos = useRef(new Set<string>());
  useEffect(() => {
    desconhecidosVistos.current = new Set();
  }, [mesaId]);
  useEffect(() => {
    if (roster.length === 0) return;
    const novos = [...presencas.keys()].filter(
      (uid) => !roster.some((r) => r.user_id === uid) && !desconhecidosVistos.current.has(uid)
    );
    if (novos.length === 0) return;
    for (const uid of novos) desconhecidosVistos.current.add(uid);
    carregar();
  }, [presencas, roster, carregar]);

  const valor = useMemo<MesaSala>(
    () => ({
      mesaId,
      mesa,
      roster,
      presencas,
      meuUserId,
      isMestre: !!meuUserId && roster.some((r) => r.user_id === meuUserId && r.role === "mestre"),
      config,
      temEspolios,
      temIniciativa,
      temLoja,
      papel: papelNaMesa(roster, meuUserId),
      precisaEscolher: precisaEscolherPersonagem(roster, meuUserId, rosterCarregado),
      recarregar: carregar,
      sair,
    }),
    [
      mesaId,
      mesa,
      roster,
      presencas,
      meuUserId,
      config,
      temEspolios,
      temIniciativa,
      temLoja,
      rosterCarregado,
      carregar,
      sair,
    ]
  );

  return <MesaSalaContext.Provider value={valor}>{children}</MesaSalaContext.Provider>;
}
