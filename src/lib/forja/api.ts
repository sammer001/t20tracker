// ============================================================
// FORJA — escrita pelo navegador (supabase-js + RLS)
// ============================================================
// Mesmo desenho das ferramentas da mesa (lib/mesa/api.ts): o cliente fala
// direto com o PostgREST e o gate é a RLS de homebrew_content — só o dono
// cria, edita e apaga. Versão e carimbos são do banco (trigger), não daqui.
//
// A validação de forma acontece ANTES, no editor (verificarRascunho). O
// banco só limita tamanho; quem lê valida de novo (lerPoderDaForja).

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ParaGravar } from "./rascunho";
import type { ConteudoNaFicha, ForjaDaFicha, RelacaoComMesa } from "./naFicha";

export async function criarNaForja(ownerId: string, conteudo: ParaGravar): Promise<string> {
  const { data, error } = await createSupabaseBrowserClient()
    .from("homebrew_content")
    .insert({
      owner_id: ownerId,
      kind: conteudo.kind,
      name: conteudo.name,
      description: conteudo.description,
      payload: conteudo.payload,
    })
    .select("id")
    .single();
  if (error) throw error;
  if (!data) throw new Error("insert em homebrew_content não devolveu linha");
  return data.id as string;
}

// `kind` não vai: o banco recusa trocar o tipo (quebraria as cópias nas fichas).
export async function atualizarNaForja(id: string, conteudo: ParaGravar): Promise<void> {
  const { error } = await createSupabaseBrowserClient()
    .from("homebrew_content")
    .update({ name: conteudo.name, description: conteudo.description, payload: conteudo.payload })
    .eq("id", id);
  if (error) throw error;
}

export async function apagarDaForja(id: string): Promise<void> {
  const { error } = await createSupabaseBrowserClient().from("homebrew_content").delete().eq("id", id);
  if (error) throw error;
}

// ─── Leitura para a ficha ───────────────────────────────────────
// O que a ficha precisa saber da Forja (ver lib/forja/naFicha.ts): em que
// mesas o herói joga, o que foi proposto/aprovado nelas e as criações de quem
// está olhando. Tudo pela RLS de quem pede — o mestre vendo a ficha de um
// jogador enxerga as relações da mesa dele, não a Forja do jogador.

type LinhaDaForjaNoBanco = {
  id: string; kind: string; name: string; description: string; payload: unknown; version: number;
};
const COLUNAS = "id, kind, name, description, payload, version";

export async function carregarForjaDaFicha(characterId: string | null): Promise<ForjaDaFicha> {
  const db = createSupabaseBrowserClient();
  const { data: { user } } = await db.auth.getUser();

  let mesasDoHeroi: string[] = [];
  if (characterId) {
    const { data, error } = await db.from("mesa_members").select("mesa_id").eq("character_id", characterId);
    if (error) throw error;
    mesasDoHeroi = [...new Set((data ?? []).map((r) => r.mesa_id as string))];
  }

  let relacoes: { mesa_id: string; homebrew_id: string; status: RelacaoComMesa["status"]; versao_aprovada: number | null }[] = [];
  if (mesasDoHeroi.length) {
    const { data, error } = await db
      .from("mesa_homebrew")
      .select("mesa_id, homebrew_id, status, versao_aprovada")
      .in("mesa_id", mesasDoHeroi);
    if (error) throw error;
    relacoes = data ?? [];
  }

  let meus: LinhaDaForjaNoBanco[] = [];
  if (user) {
    const { data, error } = await db.from("homebrew_content").select(COLUNAS).eq("owner_id", user.id).in("kind", ["poder", "item"]);
    if (error) throw error;
    meus = data ?? [];
  }

  const idsMeus = new Set(meus.map((m) => m.id));
  const idsDaMesa = [...new Set(relacoes.map((r) => r.homebrew_id))].filter((id) => !idsMeus.has(id));
  let daMesa: LinhaDaForjaNoBanco[] = [];
  if (idsDaMesa.length) {
    const { data, error } = await db.from("homebrew_content").select(COLUNAS).in("id", idsDaMesa).in("kind", ["poder", "item"]);
    if (error) throw error;
    daMesa = data ?? [];
  }

  const conteudos: ConteudoNaFicha[] = [...meus, ...daMesa].map((l) => ({
    id: l.id,
    kind: l.kind === "item" ? "item" : "poder",
    name: l.name,
    description: l.description ?? "",
    payload: l.payload,
    version: l.version,
    meu: idsMeus.has(l.id),
    mesas: relacoes
      .filter((r) => r.homebrew_id === l.id)
      .map((r) => ({ mesaId: r.mesa_id, status: r.status, versaoAprovada: r.versao_aprovada })),
  }));
  // Relação cujo conteúdo a RLS não deixou ler (apagado no meio do caminho)
  // fica de fora: aprovacaoDaCopia trata o que não está aqui como não aprovado.
  return { mesasDoHeroi, conteudos };
}
