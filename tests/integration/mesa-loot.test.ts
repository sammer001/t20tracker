import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

// O loot é a primeira feature que atravessa a fronteira Supabase↔Prisma: o baú
// é da mesa, a mochila é do personagem. Estes testes provam que a travessia
// acontece dentro do banco, autorizada, e que ninguém pega o que não deve.

async function mesaComJogador() {
  const mestre = await userClient("mestre@test.dev");
  const criada = await mestre.client.rpc("create_mesa", { name: "Aventura" });
  const mesaId = criada.data.id as string;
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();

  const jogador = await userClient("jogador@test.dev");
  const charId = await seedCharacter(jogador.userId);
  const entrou = await jogador.client.rpc("join_mesa", {
    code: data!.invite_code as string,
    character_id: charId,
  });
  if (entrou.error) throw entrou.error;

  return { mestre, mesaId, jogador, charId };
}

async function criarBau(
  mestre: Awaited<ReturnType<typeof userClient>>,
  mesaId: string,
  campos: { tibares?: number; visible_to_players?: boolean } = {}
) {
  const { data, error } = await mestre.client
    .from("mesa_loot_containers")
    .insert({ mesa_id: mesaId, nome: "Espólios", ...campos })
    .select("id")
    .single();
  if (error) throw error;
  return data!.id as string;
}

async function porItem(
  mestre: Awaited<ReturnType<typeof userClient>>,
  containerId: string,
  item_nome = "Espada Longa",
  quantidade = 1
) {
  const { data, error } = await mestre.client
    .from("mesa_loot_items")
    .insert({ container_id: containerId, item_nome, quantidade })
    .select("id")
    .single();
  if (error) throw error;
  return data!.id as string;
}

async function mochila(charId: string) {
  const { data } = await admin.from("characters").select("creation_state").eq("id", charId).single();
  const cs = (data?.creation_state ?? {}) as {
    creationInventory?: Array<{ name: string; instanceId: string }>;
    tibares?: number;
  };
  return { itens: cs.creationInventory ?? [], tibares: cs.tibares ?? 0 };
}

describe("loot: visibilidade do baú", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("jogador não vê baú que o mestre ainda não liberou", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    const bau = await criarBau(mestre, mesaId, { visible_to_players: false });
    await porItem(mestre, bau);

    expect((await jogador.client.from("mesa_loot_containers").select("id")).data ?? []).toHaveLength(0);
    expect((await jogador.client.from("mesa_loot_items").select("id")).data ?? []).toHaveLength(0);
    // O mestre vê o próprio baú fechado.
    expect((await mestre.client.from("mesa_loot_containers").select("id")).data ?? []).toHaveLength(1);
  });

  it("liberado, o jogador vê baú e itens — mas não escreve neles", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    const bau = await criarBau(mestre, mesaId, { visible_to_players: true, tibares: 90 });
    const itemId = await porItem(mestre, bau);

    expect((await jogador.client.from("mesa_loot_containers").select("id")).data ?? []).toHaveLength(1);
    expect((await jogador.client.from("mesa_loot_items").select("id")).data ?? []).toHaveLength(1);

    // Nem se servir na marra, nem se auto-liberar tibares.
    await jogador.client.from("mesa_loot_items").update({ claimed_by: jogador.userId }).eq("id", itemId);
    await jogador.client.from("mesa_loot_containers").update({ tibares: 0 }).eq("id", bau);
    const { data: intacto } = await admin
      .from("mesa_loot_items")
      .select("claimed_by")
      .eq("id", itemId)
      .single();
    const { data: bauIntacto } = await admin
      .from("mesa_loot_containers")
      .select("tibares")
      .eq("id", bau)
      .single();
    expect(intacto?.claimed_by).toBeNull();
    expect(bauIntacto?.tibares).toBe(90);
  });

  it("estranho à mesa não vê nem cria baú", async () => {
    const { mestre, mesaId } = await mesaComJogador();
    await criarBau(mestre, mesaId, { visible_to_players: true });
    const estranho = await userClient("estranho@test.dev");

    expect((await estranho.client.from("mesa_loot_containers").select("id")).data ?? []).toHaveLength(0);
    const tentou = await estranho.client
      .from("mesa_loot_containers")
      .insert({ mesa_id: mesaId, nome: "meu" });
    expect(tentou.error).not.toBeNull();
  });
});

describe("loot: pegar item", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("o item sai do baú e entra na mochila do personagem, na mesma transação", async () => {
    const { mestre, mesaId, jogador, charId } = await mesaComJogador();
    const bau = await criarBau(mestre, mesaId, { visible_to_players: true });
    const itemId = await porItem(mestre, bau, "Poção de Cura", 3);

    const r = await jogador.client.rpc("pegar_item_do_loot", { _item_id: itemId });
    expect(r.error).toBeNull();

    const { itens } = await mochila(charId);
    expect(itens.filter((i) => i.name === "Poção de Cura")).toHaveLength(3);
    // Uma ref por unidade, cada uma com instanceId próprio.
    expect(new Set(itens.map((i) => i.instanceId)).size).toBe(itens.length);

    const { data: marcado } = await admin
      .from("mesa_loot_items")
      .select("claimed_by, claimed_character_id")
      .eq("id", itemId)
      .single();
    expect(marcado?.claimed_by).toBe(jogador.userId);
    expect(marcado?.claimed_character_id).toBe(charId);
  });

  it("o segundo a clicar no mesmo item ouve que já foi", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    const bau = await criarBau(mestre, mesaId, { visible_to_players: true });
    const itemId = await porItem(mestre, bau);

    const primeiro = await jogador.client.rpc("pegar_item_do_loot", { _item_id: itemId });
    expect(primeiro.error).toBeNull();
    const segundo = await jogador.client.rpc("pegar_item_do_loot", { _item_id: itemId });
    expect(segundo.error?.message ?? "").toContain("item_ja_pego");
  });

  it("baú não liberado não se deixa saquear pelo jogador", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    const bau = await criarBau(mestre, mesaId, { visible_to_players: false });
    const itemId = await porItem(mestre, bau);

    const r = await jogador.client.rpc("pegar_item_do_loot", { _item_id: itemId });
    expect(r.error?.message ?? "").toContain("bau_nao_liberado");
  });

  it("quem não é da mesa não pega, mesmo com o id do item na mão", async () => {
    const { mestre, mesaId } = await mesaComJogador();
    const bau = await criarBau(mestre, mesaId, { visible_to_players: true });
    const itemId = await porItem(mestre, bau);
    const estranho = await userClient("estranho@test.dev");

    const r = await estranho.client.rpc("pegar_item_do_loot", { _item_id: itemId });
    expect(r.error).not.toBeNull();
    const { data } = await admin.from("mesa_loot_items").select("claimed_by").eq("id", itemId).single();
    expect(data?.claimed_by).toBeNull();
  });

  it("jogador sem personagem na mesa recebe um erro que a tela sabe explicar", async () => {
    const mestre = await userClient("mestre@test.dev");
    const criada = await mestre.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = criada.data.id as string;
    const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
    const semFicha = await userClient("semficha@test.dev");
    await semFicha.client.rpc("join_mesa", { code: data!.invite_code as string, character_id: null });

    const bau = await criarBau(mestre, mesaId, { visible_to_players: true });
    const itemId = await porItem(mestre, bau);
    const r = await semFicha.client.rpc("pegar_item_do_loot", { _item_id: itemId });
    expect(r.error?.message ?? "").toContain("sem_personagem");
  });
});

describe("loot: dividir tibares", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("divide igual e o resto vai pro primeiro que entrou na campanha", async () => {
    const { mestre, mesaId, jogador, charId } = await mesaComJogador();
    // Segundo jogador, que entra DEPOIS.
    const outro = await userClient("outro@test.dev");
    const charOutro = await seedCharacter(outro.userId);
    const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
    await outro.client.rpc("join_mesa", {
      code: data!.invite_code as string,
      character_id: charOutro,
    });

    const bau = await criarBau(mestre, mesaId, { tibares: 101 });
    const r = await mestre.client.rpc("dividir_tibares_do_loot", { _container_id: bau });
    expect(r.error).toBeNull();

    const linhas = r.data as Array<{ character_id: string; valor: number; levou_resto: boolean }>;
    expect(linhas).toHaveLength(2);
    expect(linhas.reduce((s, l) => s + l.valor, 0)).toBe(101);
    expect(linhas.find((l) => l.levou_resto)?.character_id).toBe(charId); // entrou primeiro
    expect((await mochila(charId)).tibares).toBe(51);
    expect((await mochila(charOutro)).tibares).toBe(50);

    const { data: vazio } = await admin
      .from("mesa_loot_containers")
      .select("tibares")
      .eq("id", bau)
      .single();
    expect(vazio?.tibares).toBe(0);
  });

  it("soma ao dinheiro que o personagem já tinha, não substitui", async () => {
    const { mestre, mesaId, charId } = await mesaComJogador();
    await admin
      .from("characters")
      .update({ creation_state: { tibares: 200 }, updated_at: new Date().toISOString() })
      .eq("id", charId);

    const bau = await criarBau(mestre, mesaId, { tibares: 50 });
    await mestre.client.rpc("dividir_tibares_do_loot", { _container_id: bau });
    expect((await mochila(charId)).tibares).toBe(250);
  });

  it("jogador não divide o baú — só o mestre", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    const bau = await criarBau(mestre, mesaId, { tibares: 100, visible_to_players: true });

    const r = await jogador.client.rpc("dividir_tibares_do_loot", { _container_id: bau });
    expect(r.error?.message ?? "").toContain("not_the_mestre");
    const { data } = await admin.from("mesa_loot_containers").select("tibares").eq("id", bau).single();
    expect(data?.tibares).toBe(100);
  });

  it("baú sem tibares ou mesa sem jogador com ficha não divide nada", async () => {
    const { mestre, mesaId } = await mesaComJogador();
    const vazio = await criarBau(mestre, mesaId, { tibares: 0 });
    const semTibares = await mestre.client.rpc("dividir_tibares_do_loot", { _container_id: vazio });
    expect(semTibares.error?.message ?? "").toContain("sem_tibares");

    const soMestre = await userClient("solo@test.dev");
    const criada = await soMestre.client.rpc("create_mesa", { name: "Solo" });
    const bauSolo = await criarBau(soMestre, criada.data.id as string, { tibares: 30 });
    const semGente = await soMestre.client.rpc("dividir_tibares_do_loot", { _container_id: bauSolo });
    expect(semGente.error?.message ?? "").toContain("sem_jogadores");
  });
});
