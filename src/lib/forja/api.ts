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
