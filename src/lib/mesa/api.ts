import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { configDaLinha, linhaDaConfig, type MesaConfig } from "./settings";
import type { Nota, RascunhoNota } from "./notes";

export type RosterRow = {
  user_id: string;
  display_name: string;
  role: "mestre" | "jogador";
  character_id: string | null;
  character_name: string | null;
  class_name: string | null;
  level: number | null;
};

export async function createMesa(name: string) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("create_mesa", { name });
  if (error) throw error;
  return data as { id: string; name: string; invite_code: string; status: string };
}

export async function joinMesa(code: string, characterId: string) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("join_mesa", { code, character_id: characterId });
  if (error) throw error;
  return data as { id: string; mesa_id: string };
}

export async function getRoster(mesaId: string) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("get_mesa_roster", { _mesa_id: mesaId });
  if (error) throw error;
  return (data ?? []) as RosterRow[];
}

export async function listMyMesas() {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesas")
    .select("id, name, invite_code, status")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function setMesaStatus(mesaId: string, status: "active" | "archived") {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesas").update({ status }).eq("id", mesaId);
  if (error) throw error;
}

// ─── Ferramentas do mestre ─────────────────────────────────────

export async function renameMesa(mesaId: string, name: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesas").update({ name }).eq("id", mesaId);
  if (error) throw error;
}

/** Mesa sem linha de configuração devolve o padrão — ver configDaLinha. */
export async function getMesaConfig(mesaId: string): Promise<MesaConfig> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_settings")
    .select("ausente_apos_minutos, need_greed_timeout_seconds")
    .eq("mesa_id", mesaId)
    .maybeSingle();
  if (error) throw error;
  return configDaLinha(data);
}

export async function saveMesaConfig(mesaId: string, config: MesaConfig) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from("mesa_settings")
    .upsert(linhaDaConfig(mesaId, config), { onConflict: "mesa_id" });
  if (error) throw error;
}

export async function listNotes(mesaId: string): Promise<Nota[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_notes")
    .select("id, mesa_id, author_id, title, body, created_at, updated_at")
    .eq("mesa_id", mesaId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Nota[];
}

export async function createNote(
  mesaId: string,
  authorId: string,
  rascunho: RascunhoNota
): Promise<Nota> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_notes")
    .insert({ mesa_id: mesaId, author_id: authorId, ...rascunho })
    .select("id, mesa_id, author_id, title, body, created_at, updated_at")
    .single();
  if (error) throw error;
  return data as Nota;
}

export async function updateNote(noteId: string, rascunho: RascunhoNota): Promise<Nota> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_notes")
    .update(rascunho)
    .eq("id", noteId)
    .select("id, mesa_id, author_id, title, body, created_at, updated_at")
    .single();
  if (error) throw error;
  return data as Nota;
}

export async function deleteNote(noteId: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesa_notes").delete().eq("id", noteId);
  if (error) throw error;
}
