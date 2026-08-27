import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

// A votação decide quem leva um item — então tudo que importa aqui é o que o
// BANCO garante: o d100 sai do servidor, ninguém vota duas vezes, need ganha de
// greed, empate desempata só entre os empatados e o item acaba na mochila certa.

async function mesaComDoisJogadores() {
  const mestre = await userClient("mestre@test.dev");
  const criada = await mestre.client.rpc("create_mesa", { name: "Aventura" });
  const mesaId = criada.data.id as string;
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
  const code = data!.invite_code as string;

  const a = await userClient("jogadora@test.dev");
  const charA = await seedCharacter(a.userId);
  await a.client.rpc("join_mesa", { code, character_id: charA });

  const b = await userClient("jogador@test.dev");
  const charB = await seedCharacter(b.userId);
  await b.client.rpc("join_mesa", { code, character_id: charB });

  const bau = await mestre.client
    .from("mesa_loot_containers")
    .insert({ mesa_id: mesaId, nome: "Espólios", visible_to_players: true })
    .select("id")
    .single();
  const item = await mestre.client
    .from("mesa_loot_items")
    .insert({ container_id: bau.data!.id, item_nome: "Espada Longa" })
    .select("id")
    .single();

  return { mestre, mesaId, a, charA, b, charB, bauId: bau.data!.id as string, itemId: item.data!.id as string };
}

async function mochilaDe(charId: string) {
  const { data } = await admin.from("characters").select("creation_state").eq("id", charId).single();
  const cs = (data?.creation_state ?? {}) as { creationInventory?: Array<{ name: string }> };
  return cs.creationInventory ?? [];
}

describe("need/greed: abrir e votar", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("só o mestre abre disputa", async () => {
    const { a, itemId } = await mesaComDoisJogadores();
    const r = await a.client.rpc("abrir_disputa", { _item_id: itemId });
    expect(r.error?.message ?? "").toContain("not_the_mestre");
  });

  it("o d100 vem do servidor e o voto não se repete", async () => {
    const { mestre, a, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const disputeId = d.data.id as string;

    const voto = await a.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "need" });
    expect(voto.error).toBeNull();
    expect(voto.data.rolagem).toBeGreaterThanOrEqual(1);
    expect(voto.data.rolagem).toBeLessThanOrEqual(100);

    const denovo = await a.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "greed" });
    expect(denovo.error?.message ?? "").toContain("ja_votou");
  });

  it("quem passa não rola dado", async () => {
    const { mestre, a, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const voto = await a.client.rpc("votar_na_disputa", { _dispute_id: d.data.id, _escolha: "pass" });
    expect(voto.data.rolagem).toBeNull();
  });

  it("item em disputa não pode ser pego por fora da votação", async () => {
    const { mestre, a, itemId } = await mesaComDoisJogadores();
    await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const r = await a.client.rpc("pegar_item_do_loot", { _item_id: itemId });
    expect(r.error?.message ?? "").toContain("item_em_disputa");
  });

  it("estranho à mesa não vota nem enxerga a disputa", async () => {
    const { mestre, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const estranho = await userClient("estranho@test.dev");

    const voto = await estranho.client.rpc("votar_na_disputa", { _dispute_id: d.data.id, _escolha: "need" });
    expect(voto.error).not.toBeNull();
    expect((await estranho.client.from("mesa_loot_disputes").select("id")).data ?? []).toHaveLength(0);
  });
});

describe("need/greed: encerramento", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("need ganha de greed mesmo com rolagem menor, e o item vai pro vencedor", async () => {
    const { mestre, a, charA, b, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const disputeId = d.data.id as string;

    await a.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "need" });
    await b.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "greed" });
    // Força o pior caso: quem precisa tirou 1, quem cobiça tirou 100.
    await admin.from("mesa_loot_votes").update({ rolagem: 1 }).eq("dispute_id", disputeId).eq("escolha", "need");
    await admin.from("mesa_loot_votes").update({ rolagem: 100 }).eq("dispute_id", disputeId).eq("escolha", "greed");

    const fim = await mestre.client.rpc("encerrar_disputa", { _dispute_id: disputeId });
    expect(fim.error).toBeNull();
    expect(fim.data.desfecho).toBe("need");
    expect(fim.data.vencedor_character_id).toBe(charA);

    expect((await mochilaDe(charA)).filter((i) => i.name === "Espada Longa")).toHaveLength(1);
    const { data: item } = await admin
      .from("mesa_loot_items")
      .select("claimed_character_id")
      .eq("id", itemId)
      .single();
    expect(item?.claimed_character_id).toBe(charA);
  });

  it("empate no topo desempata só entre os empatados, e sai um vencedor só", async () => {
    const { mestre, a, b, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const disputeId = d.data.id as string;

    await a.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "need" });
    await b.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "need" });
    await admin.from("mesa_loot_votes").update({ rolagem: 88 }).eq("dispute_id", disputeId);

    const fim = await mestre.client.rpc("encerrar_disputa", { _dispute_id: disputeId });
    expect(fim.error).toBeNull();
    expect(fim.data.vencedor_user_id).not.toBeNull();

    const { data: votos } = await admin
      .from("mesa_loot_votes")
      .select("user_id, rolagem, desempate")
      .eq("dispute_id", disputeId);
    // Os dois rolaram de novo; as rolagens originais continuam registradas.
    expect(votos!.every((v) => v.rolagem === 88)).toBe(true);
    expect(votos!.every((v) => v.desempate !== null)).toBe(true);
    const topo = Math.max(...votos!.map((v) => v.desempate as number));
    expect(votos!.filter((v) => v.desempate === topo)).toHaveLength(1);
  });

  it("o desempate não deixa um terceiro passar na frente", async () => {
    const { mestre, a, b, itemId, mesaId } = await mesaComDoisJogadores();
    // Terceiro jogador, com a segunda maior rolagem — perdeu o topo, não empatou.
    const { data: mesa } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
    const c = await userClient("terceiro@test.dev");
    const charC = await seedCharacter(c.userId);
    await c.client.rpc("join_mesa", { code: mesa!.invite_code as string, character_id: charC });

    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const disputeId = d.data.id as string;
    for (const quem of [a, b, c]) {
      await quem.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "need" });
    }
    await admin.from("mesa_loot_votes").update({ rolagem: 88 }).eq("dispute_id", disputeId);
    await admin.from("mesa_loot_votes").update({ rolagem: 80 }).eq("dispute_id", disputeId).eq("user_id", c.userId);

    const fim = await mestre.client.rpc("encerrar_disputa", { _dispute_id: disputeId });
    expect(fim.error).toBeNull();
    // O terceiro nunca esteve no desempate, então não pode levar — mesmo que a
    // re-rolagem dos empatados saia abaixo de 80.
    expect(fim.data.vencedor_user_id).not.toBe(c.userId);
    const { data: voto } = await admin
      .from("mesa_loot_votes")
      .select("desempate")
      .eq("dispute_id", disputeId)
      .eq("user_id", c.userId)
      .single();
    expect(voto?.desempate).toBeNull();
  });

  it("todo mundo passa: ninguém leva e o item continua pegável", async () => {
    const { mestre, a, b, charA, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    await a.client.rpc("votar_na_disputa", { _dispute_id: d.data.id, _escolha: "pass" });
    await b.client.rpc("votar_na_disputa", { _dispute_id: d.data.id, _escolha: "pass" });

    const fim = await mestre.client.rpc("encerrar_disputa", { _dispute_id: d.data.id });
    expect(fim.data.desfecho).toBe("ninguem");
    expect(fim.data.vencedor_user_id).toBeNull();

    // Encerrada e sem dono: dá pra pegar normalmente.
    const pegou = await a.client.rpc("pegar_item_do_loot", { _item_id: itemId });
    expect(pegou.error).toBeNull();
    expect((await mochilaDe(charA))).toHaveLength(1);
  });

  it("jogador não encerra votação em andamento — mas encerra depois que todos votaram", async () => {
    const { mestre, a, b, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const disputeId = d.data.id as string;

    await a.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "need" });
    const cedo = await a.client.rpc("encerrar_disputa", { _dispute_id: disputeId });
    expect(cedo.error?.message ?? "").toContain("disputa_em_andamento");

    await b.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "pass" });
    const agora = await a.client.rpc("encerrar_disputa", { _dispute_id: disputeId });
    expect(agora.error).toBeNull();
    expect(agora.data.status).toBe("encerrada");
  });

  it("prazo vencido deixa qualquer um encerrar, e quem não votou conta como passe", async () => {
    const { mestre, a, charA, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const disputeId = d.data.id as string;
    await a.client.rpc("votar_na_disputa", { _dispute_id: disputeId, _escolha: "greed" });
    // O outro jogador nunca vota; o prazo estoura.
    await admin
      .from("mesa_loot_disputes")
      .update({ prazo: new Date(Date.now() - 1000).toISOString() })
      .eq("id", disputeId);

    const fim = await a.client.rpc("encerrar_disputa", { _dispute_id: disputeId });
    expect(fim.error).toBeNull();
    expect(fim.data.desfecho).toBe("greed");
    expect(fim.data.vencedor_character_id).toBe(charA);
  });

  it("voto fora do prazo é recusado", async () => {
    const { mestre, a, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    await admin
      .from("mesa_loot_disputes")
      .update({ prazo: new Date(Date.now() - 1000).toISOString() })
      .eq("id", d.data.id);

    const voto = await a.client.rpc("votar_na_disputa", { _dispute_id: d.data.id, _escolha: "need" });
    expect(voto.error?.message ?? "").toContain("prazo_encerrado");
  });

  it("encerrar duas vezes não entrega o item duas vezes", async () => {
    const { mestre, a, b, charA, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    await a.client.rpc("votar_na_disputa", { _dispute_id: d.data.id, _escolha: "need" });
    await b.client.rpc("votar_na_disputa", { _dispute_id: d.data.id, _escolha: "pass" });

    await mestre.client.rpc("encerrar_disputa", { _dispute_id: d.data.id });
    const denovo = await mestre.client.rpc("encerrar_disputa", { _dispute_id: d.data.id });
    expect(denovo.error).toBeNull();
    expect((await mochilaDe(charA))).toHaveLength(1);
  });

  it("mestre cancela a disputa e o item volta a ser pegável", async () => {
    const { mestre, a, charA, itemId } = await mesaComDoisJogadores();
    const d = await mestre.client.rpc("abrir_disputa", { _item_id: itemId });
    const naoPode = await a.client.rpc("cancelar_disputa", { _dispute_id: d.data.id });
    expect(naoPode.error?.message ?? "").toContain("not_the_mestre");

    const cancelou = await mestre.client.rpc("cancelar_disputa", { _dispute_id: d.data.id });
    expect(cancelou.error).toBeNull();

    const pegou = await a.client.rpc("pegar_item_do_loot", { _item_id: itemId });
    expect(pegou.error).toBeNull();
    expect((await mochilaDe(charA))).toHaveLength(1);
  });
});
