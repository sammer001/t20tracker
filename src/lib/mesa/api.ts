import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { configDaLinha, linhaDaConfig, type MesaConfig } from "./settings";
import type { Nota, RascunhoNota } from "./notes";
import type { BauDeEspolios, ItemDoBau, QuinhaoDaDivisao } from "./loot";
import type { Disputa, EscolhaNeedGreed, VotoDaDisputa } from "./needGreed";
import type { EntradaDeIniciativa, EstadoDaIniciativa } from "./iniciativa";
import type { ItemDaLoja, ItemVendavel, Loja } from "./loja";
import { precoEmCentavos } from "./loja";

// ============================================================
// O PREÂMBULO, UMA VEZ SÓ
// ============================================================
// Este arquivo tinha 50 funções exportadas, 49 chamadas idênticas a
// `createSupabaseBrowserClient()` e 48 repetições de `if (error) throw error`.
// Cada função abria com as mesmas duas linhas antes de dizer o que fazia.
//
// Com um ponto único de conversão erro→exceção, instrumentar a camada (log
// estruturado, telemetria, retry com backoff) passa a ser mudança de UMA
// função, não de cinquenta.
//
// O erro lançado continua sendo o PostgrestError original, de propósito: os 15
// consumidores capturam o que já chega hoje, e envolvê-lo num tipo próprio
// mudaria o que eles pegam. Isto aqui é refatoração; trocar o tipo do erro é
// outra decisão, e merece o seu próprio commit.

type Resposta<T> = { data: T | null; error: { message: string } | null };
type Db = ReturnType<typeof createSupabaseBrowserClient>;

/** Query que devolve dado. O cliente e o `throw` do erro moram aqui. */
async function consultar<T>(fn: (db: Db) => PromiseLike<Resposta<T>>): Promise<T | null> {
  const { data, error } = await fn(createSupabaseBrowserClient());
  if (error) throw error;
  return data;
}

/**
 * Para queries com `.single()`: o PostgREST devolve ERRO quando não há
 * exatamente uma linha, então chegar aqui com `null` é estado impossível — e
 * lançar diz isso no ponto onde acontece.
 *
 * Antes cada chamador escrevia `return data as Nota`, um cast que MENTIA: se
 * `data` fosse null, o nulo saía tipado como Nota e explodia longe da causa.
 * Onde `null` é resultado legítimo (`.maybeSingle()`), use `consultar`.
 */
async function consultarUm<T>(fn: (db: Db) => PromiseLike<Resposta<T>>): Promise<T> {
  const data = await consultar(fn);
  if (data === null) throw new Error("consulta com .single() não devolveu linha");
  return data;
}

/** Query que só tem efeito (update/delete/insert sem retorno). */
async function executar(fn: (db: Db) => PromiseLike<{ error: { message: string } | null }>): Promise<void> {
  const { error } = await fn(createSupabaseBrowserClient());
  if (error) throw error;
}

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
  const data = await consultar((db) =>
    db.rpc("create_mesa", { name })
  );
  return data as { id: string; name: string; invite_code: string; status: string };
}

export async function joinMesa(code: string, characterId: string) {
  const data = await consultar((db) =>
    db.rpc("join_mesa", { code, character_id: characterId })
  );
  return data as { id: string; mesa_id: string };
}

export async function getRoster(mesaId: string) {
  const data = await consultar((db) =>
    db.rpc("get_mesa_roster", { _mesa_id: mesaId })
  );
  return (data ?? []) as RosterRow[];
}

export async function listMyMesas() {
  const data = await consultar((db) =>
    db
    .from("mesas")
    .select("id, name, invite_code, status")
    .order("created_at", { ascending: false })
  );
  return data ?? [];
}

export async function setMesaStatus(mesaId: string, status: "active" | "archived") {
  await executar((db) =>
    db.from("mesas").update({ status }).eq("id", mesaId)
  );
}

// ─── Ferramentas do mestre ─────────────────────────────────────

export async function renameMesa(mesaId: string, name: string) {
  await executar((db) =>
    db.from("mesas").update({ name }).eq("id", mesaId)
  );
}

/** Mesa sem linha de configuração devolve o padrão — ver configDaLinha. */
export async function getMesaConfig(mesaId: string): Promise<MesaConfig> {
  const data = await consultar((db) =>
    db
    .from("mesa_settings")
    .select("ausente_apos_minutos, need_greed_timeout_seconds, livros_permitidos")
    .eq("mesa_id", mesaId)
    .maybeSingle()
  );
  return configDaLinha(data);
}

export async function saveMesaConfig(mesaId: string, config: MesaConfig) {
  await executar((db) =>
    db
    .from("mesa_settings")
    .upsert(linhaDaConfig(mesaId, config), { onConflict: "mesa_id" })
  );
}

export async function listNotes(mesaId: string): Promise<Nota[]> {
  const data = await consultar((db) =>
    db
    .from("mesa_notes")
    .select("id, mesa_id, author_id, title, body, created_at, updated_at")
    .eq("mesa_id", mesaId)
    .order("updated_at", { ascending: false })
  );
  return (data ?? []) as Nota[];
}

export async function createNote(
  mesaId: string,
  authorId: string,
  rascunho: RascunhoNota
): Promise<Nota> {
  return consultarUm<Nota>((db) =>
    db
    .from("mesa_notes")
    .insert({ mesa_id: mesaId, author_id: authorId, ...rascunho })
    .select("id, mesa_id, author_id, title, body, created_at, updated_at")
    .single()
  );
}

export async function updateNote(noteId: string, rascunho: RascunhoNota): Promise<Nota> {
  return consultarUm<Nota>((db) =>
    db
    .from("mesa_notes")
    .update(rascunho)
    .eq("id", noteId)
    .select("id, mesa_id, author_id, title, body, created_at, updated_at")
    .single()
  );
}

export async function deleteNote(noteId: string) {
  await executar((db) =>
    db.from("mesa_notes").delete().eq("id", noteId)
  );
}

// ─── Espólios ──────────────────────────────────────────────────
// A RLS já decide o que cada papel enxerga: o jogador só recebe baú liberado.

export async function listLootContainers(mesaId: string): Promise<BauDeEspolios[]> {
  const data = await consultar((db) =>
    db
    .from("mesa_loot_containers")
    .select("id, mesa_id, nome, tibares, visible_to_players, limite_por_jogador, created_at, updated_at")
    .eq("mesa_id", mesaId)
    .order("created_at", { ascending: false })
  );
  return (data ?? []) as BauDeEspolios[];
}

export async function listLootItems(containerIds: string[]): Promise<ItemDoBau[]> {
  if (containerIds.length === 0) return [];
  const data = await consultar((db) =>
    db
    .from("mesa_loot_items")
    .select("id, container_id, item_nome, quantidade, claimed_by, claimed_character_id, claimed_at, created_at")
    .in("container_id", containerIds)
    .order("created_at", { ascending: true })
  );
  return (data ?? []) as ItemDoBau[];
}

export async function createLootContainer(
  mesaId: string,
  nome: string,
  tibares: number
): Promise<BauDeEspolios> {
  return consultarUm<BauDeEspolios>((db) =>
    db
    .from("mesa_loot_containers")
    .insert({ mesa_id: mesaId, nome, tibares })
    .select("id, mesa_id, nome, tibares, visible_to_players, limite_por_jogador, created_at, updated_at")
    .single()
  );
}

export async function updateLootContainer(
  containerId: string,
  campos: Partial<Pick<BauDeEspolios, "nome" | "tibares" | "visible_to_players" | "limite_por_jogador">>
) {
  await executar((db) =>
    db
    .from("mesa_loot_containers")
    .update(campos)
    .eq("id", containerId)
  );
}

export async function deleteLootContainer(containerId: string) {
  await executar((db) =>
    db.from("mesa_loot_containers").delete().eq("id", containerId)
  );
}

export async function addLootItem(
  containerId: string,
  itemNome: string,
  quantidade: number
): Promise<ItemDoBau> {
  return consultarUm<ItemDoBau>((db) =>
    db
    .from("mesa_loot_items")
    .insert({ container_id: containerId, item_nome: itemNome, quantidade })
    .select("id, container_id, item_nome, quantidade, claimed_by, claimed_character_id, claimed_at, created_at")
    .single()
  );
}

export async function removeLootItem(itemId: string) {
  await executar((db) =>
    db.from("mesa_loot_items").delete().eq("id", itemId)
  );
}

/**
 * Move o item pro personagem do jogador. Não é um update do cliente: o RPC faz
 * as duas escritas (baú e mochila) na mesma transação, com o item travado
 * (`for update`) pra dois cliques simultâneos não levarem a mesma espada.
 */
export async function pegarItemDoLoot(itemId: string): Promise<ItemDoBau> {
  const data = await consultar((db) =>
    db.rpc("pegar_item_do_loot", { _item_id: itemId })
  );
  return data as ItemDoBau;
}

export type LinhaDaDivisao = { user_id: string; character_id: string; valor: number; levou_resto: boolean };

export async function dividirTibaresDoLoot(containerId: string): Promise<LinhaDaDivisao[]> {
  const data = await consultar((db) =>
    db.rpc("dividir_tibares_do_loot", { _container_id: containerId })
  );
  return (data ?? []) as LinhaDaDivisao[];
}

export type { QuinhaoDaDivisao };

// ─── Need/greed ────────────────────────────────────────────────
// Nenhuma escrita direta: disputa e voto não têm policy de insert/update, só
// os RPCs. É o que garante que a rolagem d100 saia do servidor e que ninguém
// vote duas vezes nem edite o próprio d100.

export async function listDisputes(containerIds: string[]): Promise<Disputa[]> {
  if (containerIds.length === 0) return [];
  const data = await consultar((db) =>
    db
    .from("mesa_loot_disputes")
    .select("id, item_id, container_id, status, prazo, vencedor_user_id, vencedor_character_id, desfecho, created_at, encerrada_em")
    .in("container_id", containerIds)
    .order("created_at", { ascending: false })
  );
  return (data ?? []) as Disputa[];
}

export async function listVotes(disputeIds: string[]): Promise<VotoDaDisputa[]> {
  if (disputeIds.length === 0) return [];
  const data = await consultar((db) =>
    db
    .from("mesa_loot_votes")
    .select("id, dispute_id, user_id, character_id, escolha, rolagem, desempate, created_at")
    .in("dispute_id", disputeIds)
    .order("created_at", { ascending: true })
  );
  return (data ?? []) as VotoDaDisputa[];
}

export async function abrirDisputa(itemId: string): Promise<Disputa> {
  const data = await consultar((db) =>
    db.rpc("abrir_disputa", { _item_id: itemId })
  );
  return data as Disputa;
}

export async function votarNaDisputa(
  disputeId: string,
  escolha: EscolhaNeedGreed
): Promise<VotoDaDisputa> {
  const data = await consultar((db) =>
    db.rpc("votar_na_disputa", {
    _dispute_id: disputeId,
    _escolha: escolha,
  })
  );
  return data as VotoDaDisputa;
}

export async function encerrarDisputa(disputeId: string): Promise<Disputa> {
  const data = await consultar((db) =>
    db.rpc("encerrar_disputa", { _dispute_id: disputeId })
  );
  return data as Disputa;
}

export async function cancelarDisputa(disputeId: string): Promise<void> {
  await executar((db) =>
    db.rpc("cancelar_disputa", { _dispute_id: disputeId })
  );
}

// ─── Iniciativa ────────────────────────────────────────────────
// Escrita direta com RLS (só o mestre passa) — não há regra de negócio no
// meio: quem decide ordem e turno é lógica pura no cliente, e o banco só
// guarda. É diferente do loot, onde pegar item mexe na ficha de alguém.

export async function getIniciativa(mesaId: string): Promise<EstadoDaIniciativa | null> {
  // `.maybeSingle()`: mesa sem combate aberto não tem linha, e isso é
  // resultado válido, não erro. O tipo vai no parâmetro de `consultar` em vez
  // de num cast sobre o valor — assim o `| null` fica no tipo, e não escondido
  // atrás de um `as` que o compilador aceitava por engano.
  return consultar<EstadoDaIniciativa>((db) =>
    db
    .from("mesa_iniciativa")
    .select("mesa_id, rodada, turno_de, atualizada_em")
    .eq("mesa_id", mesaId)
    .maybeSingle()
  );
}

const COLUNAS_DA_ENTRADA =
  "id, mesa_id, nome, valor, dado, bonus, character_id, user_id, created_at, pv_atual, pv_max, pm_atual, pm_max, defesa, ataque";

export async function listEntradasDeIniciativa(mesaId: string): Promise<EntradaDeIniciativa[]> {
  const data = await consultar((db) =>
    db
    .from("mesa_iniciativa_entradas")
    .select(COLUNAS_DA_ENTRADA)
    .eq("mesa_id", mesaId)
    .order("valor", { ascending: false })
    .order("created_at", { ascending: true })
  );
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
  return consultarUm<EntradaDeIniciativa>((db) =>
    db
    .from("mesa_iniciativa_entradas")
    .insert({ mesa_id: mesaId, ...entrada })
    .select(COLUNAS_DA_ENTRADA)
    .single()
  );
}

export async function updateEntradaDeIniciativa(
  entradaId: string,
  campos: Partial<Pick<EntradaDeIniciativa, "nome" | "valor" | "pv_atual" | "pm_atual">>
) {
  await executar((db) =>
    db
    .from("mesa_iniciativa_entradas")
    .update(campos)
    .eq("id", entradaId)
  );
}

export async function removeEntradaDeIniciativa(entradaId: string) {
  await executar((db) =>
    db.from("mesa_iniciativa_entradas").delete().eq("id", entradaId)
  );
}

export async function salvarEstadoDaIniciativa(
  mesaId: string,
  estado: { rodada: number; turno_de: string | null }
) {
  await executar((db) =>
    db
    .from("mesa_iniciativa")
    .upsert(
      { mesa_id: mesaId, ...estado, atualizada_em: new Date().toISOString() },
      { onConflict: "mesa_id" }
    )
  );
}

/** Encerra o combate: some a lista e o estado volta à estaca zero. */
export async function limparIniciativa(mesaId: string) {
  // Duas operações, em ordem: as entradas primeiro, o estado depois. Se a
  // primeira falhar, `executar` lança e a segunda nem roda — mesmo
  // comportamento de antes, quando cada uma tinha seu próprio `if (error)`.
  await executar((db) =>
    db.from("mesa_iniciativa_entradas").delete().eq("mesa_id", mesaId)
  );
  await executar((db) =>
    db.from("mesa_iniciativa").delete().eq("mesa_id", mesaId)
  );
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
  const data = await consultar((db) =>
    db.rpc("definir_vitais", {
    _character_id: characterId,
    _current_hp: vitais.current_hp ?? null,
    _current_pm: vitais.current_pm ?? null,
  })
  );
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
  await executar((db) =>
    db.rpc("transferir_mestre", {
    _mesa_id: mesaId,
    _novo_mestre: novoMestreUserId,
  })
  );
}

/** Fica na mesa sem personagem; escolher um depois desmarca. */
export async function virarEspectador(mesaId: string) {
  await executar((db) =>
    db.rpc("virar_espectador", { _mesa_id: mesaId })
  );
}

export async function escolherMeuPersonagem(mesaId: string, characterId: string) {
  await executar((db) =>
    db.rpc("set_my_character", {
    _mesa_id: mesaId,
    _character_id: characterId,
  })
  );
}

// ─── Lojas ─────────────────────────────────────────────────────
// Mesmo desenho do baú: leitura direta com RLS (o jogador só enxerga loja
// aberta), escrita da prateleira só do mestre, e as duas transações que tocam
// a ficha — comprar e vender — passam por RPC, porque mexem no dinheiro e na
// mochila do personagem na mesma operação.

export async function listLojas(mesaId: string): Promise<Loja[]> {
  const data = await consultar((db) =>
    db
    .from("mesa_shops")
    .select("id, mesa_id, nome, descricao, aberta, taxa_recompra, created_at, updated_at")
    .eq("mesa_id", mesaId)
    .order("created_at", { ascending: false })
  );
  return (data ?? []) as Loja[];
}

export async function listItensDasLojas(shopIds: string[]): Promise<ItemDaLoja[]> {
  if (shopIds.length === 0) return [];
  const data = await consultar((db) =>
    db
    .from("mesa_shop_items")
    .select("id, shop_id, item_nome, preco_centavos, estoque, created_at")
    .in("shop_id", shopIds)
    .order("item_nome", { ascending: true })
  );
  return (data ?? []) as ItemDaLoja[];
}

export async function createLoja(
  mesaId: string,
  campos: { nome: string; descricao?: string; taxa_recompra?: number }
): Promise<Loja> {
  return consultarUm<Loja>((db) =>
    db
    .from("mesa_shops")
    .insert({ mesa_id: mesaId, ...campos })
    .select("id, mesa_id, nome, descricao, aberta, taxa_recompra, created_at, updated_at")
    .single()
  );
}

export async function updateLoja(
  shopId: string,
  campos: Partial<Pick<Loja, "nome" | "descricao" | "aberta" | "taxa_recompra">>
) {
  await executar((db) =>
    db.from("mesa_shops").update(campos).eq("id", shopId)
  );
}

export async function deleteLoja(shopId: string) {
  await executar((db) =>
    db.from("mesa_shops").delete().eq("id", shopId)
  );
}

export async function addItemNaLoja(
  shopId: string,
  itemNome: string,
  precoCentavos: number,
  estoque: number | null
): Promise<ItemDaLoja> {
  return consultarUm<ItemDaLoja>((db) =>
    db
    .from("mesa_shop_items")
    .insert({ shop_id: shopId, item_nome: itemNome, preco_centavos: precoCentavos, estoque })
    .select("id, shop_id, item_nome, preco_centavos, estoque, created_at")
    .single()
  );
}

export async function updateItemDaLoja(
  itemId: string,
  campos: Partial<Pick<ItemDaLoja, "preco_centavos" | "estoque">>
) {
  await executar((db) =>
    db.from("mesa_shop_items").update(campos).eq("id", itemId)
  );
}

export async function removeItemDaLoja(itemId: string) {
  await executar((db) =>
    db.from("mesa_shop_items").delete().eq("id", itemId)
  );
}

/** Debita os tibares e põe o item na mochila na mesma transação. */
export async function comprarNaLoja(shopItemId: string, quantidade: number): Promise<ItemDaLoja> {
  const data = await consultar((db) =>
    db.rpc("comprar_na_loja", {
    _shop_item_id: shopItemId,
    _quantidade: quantidade,
  })
  );
  return data as ItemDaLoja;
}

export type Venda = { item_nome: string; valor: number; saldo: number };

/**
 * Vende UMA instância da mochila. O preço não vai daqui: o banco lê o catálogo
 * (item_precos) e a taxa da loja — senão vender seria digitar o próprio saldo.
 */
export async function venderNaLoja(shopId: string, instanceId: string): Promise<Venda> {
  const data = await consultar((db) =>
    db.rpc("vender_na_loja", {
    _shop_id: shopId,
    _instance_id: instanceId,
  })
  );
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
  // Personagem sem linha (apagado, ou id inválido) devolve null — daí o
  // `data?.` logo abaixo. O tipo é explícito porque a seleção é de uma coluna
  // só e a inferência do cliente não alcança o formato do JSON.
  const data = await consultar<{ creation_state: unknown }>((db) =>
    db
    .from("characters")
    .select("creation_state")
    .eq("id", characterId)
    .maybeSingle()
  );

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
