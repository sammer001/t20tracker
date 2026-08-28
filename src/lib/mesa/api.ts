import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { configDaLinha, linhaDaConfig, type MesaConfig } from "./settings";
import type { Nota, RascunhoNota } from "./notes";
import type { BauDeEspolios, ItemDoBau, QuinhaoDaDivisao } from "./loot";
import type { Disputa, EscolhaNeedGreed, VotoDaDisputa } from "./needGreed";
import type { EntradaDeIniciativa, EstadoDaIniciativa } from "./iniciativa";

export type RosterRow = {
  user_id: string;
  display_name: string;
  role: "mestre" | "jogador";
  character_id: string | null;
  character_name: string | null;
  class_name: string | null;
  level: number | null;
  // Vitais direto do roster: a sala mostra as barras sem rodar o motor de
  // cada jogador (max_hp/max_pm são espelhos que a ficha sincroniza).
  current_hp: number | null;
  max_hp: number | null;
  current_pm: number | null;
  max_pm: number | null;
  /** Está na mesa só pra assistir — sem personagem, e a sala para de perguntar. */
  espectador: boolean;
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
    .select("ausente_apos_minutos, need_greed_timeout_seconds, livros_permitidos")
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

// ─── Espólios ──────────────────────────────────────────────────
// A RLS já decide o que cada papel enxerga: o jogador só recebe baú liberado.

export async function listLootContainers(mesaId: string): Promise<BauDeEspolios[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_loot_containers")
    .select("id, mesa_id, nome, tibares, visible_to_players, created_at, updated_at")
    .eq("mesa_id", mesaId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as BauDeEspolios[];
}

export async function listLootItems(containerIds: string[]): Promise<ItemDoBau[]> {
  if (containerIds.length === 0) return [];
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_loot_items")
    .select("id, container_id, item_nome, quantidade, claimed_by, claimed_character_id, claimed_at, created_at")
    .in("container_id", containerIds)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ItemDoBau[];
}

export async function createLootContainer(
  mesaId: string,
  nome: string,
  tibares: number
): Promise<BauDeEspolios> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_loot_containers")
    .insert({ mesa_id: mesaId, nome, tibares })
    .select("id, mesa_id, nome, tibares, visible_to_players, created_at, updated_at")
    .single();
  if (error) throw error;
  return data as BauDeEspolios;
}

export async function updateLootContainer(
  containerId: string,
  campos: Partial<Pick<BauDeEspolios, "nome" | "tibares" | "visible_to_players">>
) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from("mesa_loot_containers")
    .update(campos)
    .eq("id", containerId);
  if (error) throw error;
}

export async function deleteLootContainer(containerId: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesa_loot_containers").delete().eq("id", containerId);
  if (error) throw error;
}

export async function addLootItem(
  containerId: string,
  itemNome: string,
  quantidade: number
): Promise<ItemDoBau> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_loot_items")
    .insert({ container_id: containerId, item_nome: itemNome, quantidade })
    .select("id, container_id, item_nome, quantidade, claimed_by, claimed_character_id, claimed_at, created_at")
    .single();
  if (error) throw error;
  return data as ItemDoBau;
}

export async function removeLootItem(itemId: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesa_loot_items").delete().eq("id", itemId);
  if (error) throw error;
}

/**
 * Move o item pro personagem do jogador. Não é um update do cliente: o RPC faz
 * as duas escritas (baú e mochila) na mesma transação, com o item travado
 * (`for update`) pra dois cliques simultâneos não levarem a mesma espada.
 */
export async function pegarItemDoLoot(itemId: string): Promise<ItemDoBau> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("pegar_item_do_loot", { _item_id: itemId });
  if (error) throw error;
  return data as ItemDoBau;
}

export type LinhaDaDivisao = { user_id: string; character_id: string; valor: number; levou_resto: boolean };

export async function dividirTibaresDoLoot(containerId: string): Promise<LinhaDaDivisao[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("dividir_tibares_do_loot", { _container_id: containerId });
  if (error) throw error;
  return (data ?? []) as LinhaDaDivisao[];
}

export type { QuinhaoDaDivisao };

// ─── Need/greed ────────────────────────────────────────────────
// Nenhuma escrita direta: disputa e voto não têm policy de insert/update, só
// os RPCs. É o que garante que a rolagem d100 saia do servidor e que ninguém
// vote duas vezes nem edite o próprio d100.

export async function listDisputes(containerIds: string[]): Promise<Disputa[]> {
  if (containerIds.length === 0) return [];
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_loot_disputes")
    .select("id, item_id, container_id, status, prazo, vencedor_user_id, vencedor_character_id, desfecho, created_at, encerrada_em")
    .in("container_id", containerIds)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Disputa[];
}

export async function listVotes(disputeIds: string[]): Promise<VotoDaDisputa[]> {
  if (disputeIds.length === 0) return [];
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_loot_votes")
    .select("id, dispute_id, user_id, character_id, escolha, rolagem, desempate, created_at")
    .in("dispute_id", disputeIds)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as VotoDaDisputa[];
}

export async function abrirDisputa(itemId: string): Promise<Disputa> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("abrir_disputa", { _item_id: itemId });
  if (error) throw error;
  return data as Disputa;
}

export async function votarNaDisputa(
  disputeId: string,
  escolha: EscolhaNeedGreed
): Promise<VotoDaDisputa> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("votar_na_disputa", {
    _dispute_id: disputeId,
    _escolha: escolha,
  });
  if (error) throw error;
  return data as VotoDaDisputa;
}

export async function encerrarDisputa(disputeId: string): Promise<Disputa> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("encerrar_disputa", { _dispute_id: disputeId });
  if (error) throw error;
  return data as Disputa;
}

export async function cancelarDisputa(disputeId: string): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.rpc("cancelar_disputa", { _dispute_id: disputeId });
  if (error) throw error;
}

// ─── Iniciativa ────────────────────────────────────────────────
// Escrita direta com RLS (só o mestre passa) — não há regra de negócio no
// meio: quem decide ordem e turno é lógica pura no cliente, e o banco só
// guarda. É diferente do loot, onde pegar item mexe na ficha de alguém.

export async function getIniciativa(mesaId: string): Promise<EstadoDaIniciativa | null> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_iniciativa")
    .select("mesa_id, rodada, turno_de, atualizada_em")
    .eq("mesa_id", mesaId)
    .maybeSingle();
  if (error) throw error;
  return (data as EstadoDaIniciativa) ?? null;
}

export async function listEntradasDeIniciativa(mesaId: string): Promise<EntradaDeIniciativa[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_iniciativa_entradas")
    .select("id, mesa_id, nome, valor, dado, bonus, character_id, user_id, created_at")
    .eq("mesa_id", mesaId)
    .order("valor", { ascending: false })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as EntradaDeIniciativa[];
}

export type RolagemDeIniciativa = {
  entrada: EntradaDeIniciativa;
  rolagem: { dado: number; bonus: number; total: number; pericia: string };
};

/**
 * O jogador rola a PRÓPRIA iniciativa. Não é RPC do Supabase: o número é
 * 1d20 + o modificador da perícia Iniciativa, que só o motor (TypeScript)
 * sabe calcular — então quem rola é a rota no servidor Node, e o cliente não
 * manda dado nem bônus.
 */
export async function rolarMinhaIniciativa(mesaId: string): Promise<RolagemDeIniciativa> {
  const r = await fetch(`/api/mesas/${mesaId}/iniciativa`, { method: "POST" });
  if (!r.ok) {
    const corpo = (await r.json().catch(() => ({}))) as { error?: string };
    throw new Error(corpo.error ?? "falha_ao_rolar");
  }
  return (await r.json()) as RolagemDeIniciativa;
}

export async function addEntradaDeIniciativa(
  mesaId: string,
  entrada: { nome: string; valor: number; character_id?: string | null; user_id?: string | null }
): Promise<EntradaDeIniciativa> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_iniciativa_entradas")
    .insert({ mesa_id: mesaId, ...entrada })
    .select("id, mesa_id, nome, valor, dado, bonus, character_id, user_id, created_at")
    .single();
  if (error) throw error;
  return data as EntradaDeIniciativa;
}

export async function updateEntradaDeIniciativa(
  entradaId: string,
  campos: Partial<Pick<EntradaDeIniciativa, "nome" | "valor">>
) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from("mesa_iniciativa_entradas")
    .update(campos)
    .eq("id", entradaId);
  if (error) throw error;
}

export async function removeEntradaDeIniciativa(entradaId: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesa_iniciativa_entradas").delete().eq("id", entradaId);
  if (error) throw error;
}

export async function salvarEstadoDaIniciativa(
  mesaId: string,
  estado: { rodada: number; turno_de: string | null }
) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from("mesa_iniciativa")
    .upsert(
      { mesa_id: mesaId, ...estado, atualizada_em: new Date().toISOString() },
      { onConflict: "mesa_id" }
    );
  if (error) throw error;
}

/** Encerra o combate: some a lista e o estado volta à estaca zero. */
export async function limparIniciativa(mesaId: string) {
  const supabase = createSupabaseBrowserClient();
  const apagou = await supabase.from("mesa_iniciativa_entradas").delete().eq("mesa_id", mesaId);
  if (apagou.error) throw apagou.error;
  const zerou = await supabase.from("mesa_iniciativa").delete().eq("mesa_id", mesaId);
  if (zerou.error) throw zerou.error;
}

// ─── Vitais (PV/PM) ────────────────────────────────────────────

export type Vitais = {
  current_hp: number | null;
  max_hp: number | null;
  current_pm: number | null;
  max_pm: number | null;
};

/**
 * Ajusta PV/PM de um personagem. Autorização e clamp moram no banco
 * (definir_vitais): dono ou mestre da mesa em que o personagem joga, PV entre
 * -max e max, PM entre 0 e max. Passar null num campo deixa ele como está.
 */
export async function definirVitais(
  characterId: string,
  vitais: { current_hp?: number | null; current_pm?: number | null }
): Promise<Vitais> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("definir_vitais", {
    _character_id: characterId,
    _current_hp: vitais.current_hp ?? null,
    _current_pm: vitais.current_pm ?? null,
  });
  if (error) throw error;
  const linha = (Array.isArray(data) ? data[0] : data) as Vitais;
  return linha;
}

// ─── Cargo de mestre e papel na mesa ───────────────────────────

/**
 * Passa o cargo pra outro membro. Unilateral e reversível — quem recebe pode
 * devolver. Não dá pra fazer por update direto: a policy de `mesas` só aceita
 * linha em que quem escreve continua sendo o mestre.
 */
export async function transferirMestre(mesaId: string, novoMestreUserId: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.rpc("transferir_mestre", {
    _mesa_id: mesaId,
    _novo_mestre: novoMestreUserId,
  });
  if (error) throw error;
}

/** Fica na mesa sem personagem; escolher um depois desmarca. */
export async function virarEspectador(mesaId: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.rpc("virar_espectador", { _mesa_id: mesaId });
  if (error) throw error;
}

export async function escolherMeuPersonagem(mesaId: string, characterId: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.rpc("set_my_character", {
    _mesa_id: mesaId,
    _character_id: characterId,
  });
  if (error) throw error;
}
