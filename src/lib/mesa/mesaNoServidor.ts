// ─── A mesa vista do servidor ──────────────────────────────────
// A criação de personagem é Server Component (o catálogo de raças/classes sai
// do Prisma antes de chegar ao navegador), então quando o wizard abre no
// contexto de uma campanha — /personagens/criar?mesa=<id> — é aqui que a mesa
// é carregada.
//
// Quem faz o gate é a RLS, não este arquivo: `mesas` e `mesa_settings` só
// deixam membro ler. Não-membro (ou id inventado na URL) recebe null e o
// wizard abre normal, sem restrição de campanha — a URL não vira um jeito de
// descobrir que mesa existe.

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { configDaLinha } from "./settings";

export type MesaDaCriacao = {
  id: string;
  nome: string;
  /** null = campanha sem restrição de livros. Ver lib/mesa/catalogo.ts. */
  livrosPermitidos: string[] | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function carregarMesaDaCriacao(
  mesaId: string | string[] | undefined
): Promise<MesaDaCriacao | null> {
  const id = typeof mesaId === "string" ? mesaId : null;
  // Sem o formato certo nem chega ao banco: `eq` num uuid inválido é erro de
  // cast no Postgres, não "não achei".
  if (!id || !UUID.test(id)) return null;

  const supabase = await createSupabaseServerClient();
  const { data: mesa } = await supabase
    .from("mesas")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();
  if (!mesa) return null;

  const { data: linha } = await supabase
    .from("mesa_settings")
    .select("ausente_apos_minutos, need_greed_timeout_seconds, livros_permitidos")
    .eq("mesa_id", id)
    .maybeSingle();

  return {
    id: mesa.id as string,
    nome: mesa.name as string,
    livrosPermitidos: configDaLinha(linha).livrosPermitidos,
  };
}
