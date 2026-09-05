import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { configDaLinha, linhaDaConfig, type MesaConfig } from "./settings";
import type { Nota, RascunhoNota } from "./notes";
import type { BauDeEspolios, ItemDoBau, QuinhaoDaDivisao } from "./loot";
import type { Disputa, EscolhaNeedGreed, VotoDaDisputa } from "./needGreed";
import type { EntradaDeIniciativa, EstadoDaIniciativa } from "./iniciativa";
import type { ItemDaLoja, ItemVendavel, Loja } from "./loja";
import { precoEmCentavos } from "./loja";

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
    .select("id, mesa_id, nome, tibares, visible_to_players, limite_por_jogador, created_at, updated_at")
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
    .select("id, mesa_id, nome, tibares, visible_to_players, limite_por_jogador, created_at, updated_at")
    .single();
  if (error) throw error;
  return data as BauDeEspolios;
}

export async function updateLootContainer(
  containerId: string,
  campos: Partial<Pick<BauDeEspolios, "nome" | "tibares" | "visible_to_players" | "limite_por_jogador">>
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

const COLUNAS_DA_ENTRADA =
  "id, mesa_id, nome, valor, dado, bonus, character_id, user_id, created_at, pv_atual, pv_max, pm_atual, pm_max, defesa, ataque";

export async function listEntradasDeIniciativa(mesaId: string): Promise<EntradaDeIniciativa[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_iniciativa_entradas")
    .select(COLUNAS_DA_ENTRADA)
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
  entrada: {
    nome: string;
    valor: number;
    character_id?: string | null;
    user_id?: string | null;
    pv_atual?: number;
    pv_max?: number;
    pm_atual?: number | null;
    pm_max?: number | null;
    defesa?: number | null;
    ataque?: string | null;
  }
): Promise<EntradaDeIniciativa> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_iniciativa_entradas")
    .insert({ mesa_id: mesaId, ...entrada })
    .select(COLUNAS_DA_ENTRADA)
    .single();
  if (error) throw error;
  return data as EntradaDeIniciativa;
}

export async function updateEntradaDeIniciativa(
  entradaId: string,
  campos: Partial<Pick<EntradaDeIniciativa, "nome" | "valor" | "pv_atual" | "pm_atual">>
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

// ─── Lojas ─────────────────────────────────────────────────────
// Mesmo desenho do baú: leitura direta com RLS (o jogador só enxerga loja
// aberta), escrita da prateleira só do mestre, e as duas transações que tocam
// a ficha — comprar e vender — passam por RPC, porque mexem no dinheiro e na
// mochila do personagem na mesma operação.

export async function listLojas(mesaId: string): Promise<Loja[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_shops")
    .select("id, mesa_id, nome, descricao, aberta, taxa_recompra, created_at, updated_at")
    .eq("mesa_id", mesaId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Loja[];
}

export async function listItensDasLojas(shopIds: string[]): Promise<ItemDaLoja[]> {
  if (shopIds.length === 0) return [];
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_shop_items")
    .select("id, shop_id, item_nome, preco_centavos, estoque, created_at")
    .in("shop_id", shopIds)
    .order("item_nome", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ItemDaLoja[];
}

export async function createLoja(
  mesaId: string,
  campos: { nome: string; descricao?: string; taxa_recompra?: number }
): Promise<Loja> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_shops")
    .insert({ mesa_id: mesaId, ...campos })
    .select("id, mesa_id, nome, descricao, aberta, taxa_recompra, created_at, updated_at")
    .single();
  if (error) throw error;
  return data as Loja;
}

export async function updateLoja(
  shopId: string,
  campos: Partial<Pick<Loja, "nome" | "descricao" | "aberta" | "taxa_recompra">>
) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesa_shops").update(campos).eq("id", shopId);
  if (error) throw error;
}

export async function deleteLoja(shopId: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesa_shops").delete().eq("id", shopId);
  if (error) throw error;
}

export async function addItemNaLoja(
  shopId: string,
  itemNome: string,
  precoCentavos: number,
  estoque: number | null
): Promise<ItemDaLoja> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_shop_items")
    .insert({ shop_id: shopId, item_nome: itemNome, preco_centavos: precoCentavos, estoque })
    .select("id, shop_id, item_nome, preco_centavos, estoque, created_at")
    .single();
  if (error) throw error;
  return data as ItemDaLoja;
}

export async function updateItemDaLoja(
  itemId: string,
  campos: Partial<Pick<ItemDaLoja, "preco_centavos" | "estoque">>
) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesa_shop_items").update(campos).eq("id", itemId);
  if (error) throw error;
}

export async function removeItemDaLoja(itemId: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from("mesa_shop_items").delete().eq("id", itemId);
  if (error) throw error;
}

/** Debita os tibares e põe o item na mochila na mesma transação. */
export async function comprarNaLoja(shopItemId: string, quantidade: number): Promise<ItemDaLoja> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("comprar_na_loja", {
    _shop_item_id: shopItemId,
    _quantidade: quantidade,
  });
  if (error) throw error;
  return data as ItemDaLoja;
}

export type Venda = { item_nome: string; valor: number; saldo: number };

/**
 * Vende UMA instância da mochila. O preço não vai daqui: o banco lê o catálogo
 * (item_precos) e a taxa da loja — senão vender seria digitar o próprio saldo.
 */
export async function venderNaLoja(shopId: string, instanceId: string): Promise<Venda> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("vender_na_loja", {
    _shop_id: shopId,
    _instance_id: instanceId,
  });
  if (error) throw error;
  const linhas = (data ?? []) as Venda[];
  return linhas[0];
}

/**
 * A mochila e a carteira do próprio jogador, pra aba de venda.
 *
 * Lê `characters` direto do navegador porque a RLS dessa tabela é do DONO
 * (characters_rw_own) — o jogador só alcança a própria ficha. O preço aqui é
 * só previsão de tela: quem decide o valor da venda é o banco.
 */
export async function getMinhaMochila(
  characterId: string
): Promise<{ tibares: number; itens: ItemVendavel[] }> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("characters")
    .select("creation_state")
    .eq("id", characterId)
    .maybeSingle();
  if (error) throw error;

  const estado = (data?.creation_state ?? {}) as {
    tibares?: number;
    creationInventory?: { name?: string; instanceId?: string }[];
  };
  // Import dinâmico: o catálogo de itens são 115 KB, e este módulo é importado
  // por dez rotas de mesa (lista, sala, notas, iniciativa, configurações…) que
  // nunca chegam nesta função. Estaticamente, todas pagavam pelo catálogo por
  // causa de UMA consulta de preço. Aqui ele só é buscado por quem abre a
  // mochila, e o import já está dentro de uma função assíncrona.
  const { CREATION_ITEMS } = await import("@/lib/constants/items");
  const itens = (estado.creationInventory ?? [])
    .filter((ref) => ref && typeof ref.instanceId === "string" && typeof ref.name === "string")
    .map((ref) => ({
      instanceId: ref.instanceId!,
      nome: ref.name!,
      precoCentavos: precoEmCentavos(CREATION_ITEMS[ref.name!]?.price),
    }));
  return { tibares: Math.max(0, Math.floor(Number(estado.tibares) || 0)), itens };
}
