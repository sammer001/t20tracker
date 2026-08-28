import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

// Transferir o cargo muda quem manda na mesa — então tudo que importa está no
// banco: quem pode transferir, o que acontece com os dois lados, e o que o
// mestre novo passa (ou não) a enxergar.

async function mesaComJogador() {
  const mestre = await userClient("mestre@test.dev");
  const criada = await mestre.client.rpc("create_mesa", { name: "Aventura" });
  const mesaId = criada.data.id as string;
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();

  const jogador = await userClient("jogador@test.dev");
  const charId = await seedCharacter(jogador.userId);
  await jogador.client.rpc("join_mesa", {
    code: data!.invite_code as string,
    character_id: charId,
  });

  return { mestre, mesaId, jogador, charId };
}

async function papeis(mesaId: string) {
  const { data } = await admin
    .from("mesa_members")
    .select("user_id, role, character_id, espectador")
    .eq("mesa_id", mesaId);
  return data as Array<{ user_id: string; role: string; character_id: string | null; espectador: boolean }>;
}

describe("transferir_mestre", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("o cargo troca de mãos nos dois lados e na mesa", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();

    const r = await mestre.client.rpc("transferir_mestre", {
      _mesa_id: mesaId,
      _novo_mestre: jogador.userId,
    });
    expect(r.error).toBeNull();

    const { data: mesa } = await admin.from("mesas").select("mestre_id").eq("id", mesaId).single();
    expect(mesa?.mestre_id).toBe(jogador.userId);

    const linhas = await papeis(mesaId);
    expect(linhas.find((l) => l.user_id === jogador.userId)?.role).toBe("mestre");
    expect(linhas.find((l) => l.user_id === mestre.userId)?.role).toBe("jogador");
    // O mestre antigo fica sem personagem — é o que faz a sala perguntar.
    expect(linhas.find((l) => l.user_id === mestre.userId)?.character_id).toBeNull();
  });

  it("o mestre novo ganha as ferramentas; o antigo perde", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    await mestre.client.rpc("transferir_mestre", {
      _mesa_id: mesaId,
      _novo_mestre: jogador.userId,
    });

    // O novo escreve as regras da mesa...
    const dele = await jogador.client
      .from("mesa_settings")
      .upsert({ mesa_id: mesaId, ausente_apos_minutos: 9 });
    expect(dele.error).toBeNull();

    // ...e o antigo não escreve mais.
    await mestre.client.from("mesa_settings").update({ ausente_apos_minutos: 99 }).eq("mesa_id", mesaId);
    const { data } = await admin
      .from("mesa_settings")
      .select("ausente_apos_minutos")
      .eq("mesa_id", mesaId)
      .single();
    expect(data?.ausente_apos_minutos).toBe(9);
  });

  it("as notas do mestre antigo continuam dele — o novo não herda leitura", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    await mestre.client
      .from("mesa_notes")
      .insert({ mesa_id: mesaId, author_id: mestre.userId, title: "Plano", body: "o traidor é o bardo" });

    await mestre.client.rpc("transferir_mestre", {
      _mesa_id: mesaId,
      _novo_mestre: jogador.userId,
    });

    const doNovo = await jogador.client.from("mesa_notes").select("id").eq("mesa_id", mesaId);
    expect(doNovo.data ?? []).toHaveLength(0);
    // E quem escreveu continua lendo as suas.
    const doAntigo = await mestre.client.from("mesa_notes").select("id").eq("mesa_id", mesaId);
    expect(doAntigo.data ?? []).toHaveLength(1);
  });

  it("jogador não se promove sozinho", async () => {
    const { mesaId, jogador } = await mesaComJogador();
    const r = await jogador.client.rpc("transferir_mestre", {
      _mesa_id: mesaId,
      _novo_mestre: jogador.userId,
    });
    expect(r.error?.message ?? "").toContain("not_the_mestre");
  });

  it("não dá pra passar o cargo pra quem não é da mesa", async () => {
    const { mestre, mesaId } = await mesaComJogador();
    const estranho = await userClient("estranho@test.dev");
    const r = await mestre.client.rpc("transferir_mestre", {
      _mesa_id: mesaId,
      _novo_mestre: estranho.userId,
    });
    expect(r.error?.message ?? "").toContain("novo_mestre_nao_e_membro");
  });

  it("é reversível: o novo mestre devolve o cargo", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    await mestre.client.rpc("transferir_mestre", { _mesa_id: mesaId, _novo_mestre: jogador.userId });
    const volta = await jogador.client.rpc("transferir_mestre", {
      _mesa_id: mesaId,
      _novo_mestre: mestre.userId,
    });
    expect(volta.error).toBeNull();
    const { data } = await admin.from("mesas").select("mestre_id").eq("id", mesaId).single();
    expect(data?.mestre_id).toBe(mestre.userId);
  });
});

describe("espectador", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("o mestre antigo pode escolher só assistir", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    await mestre.client.rpc("transferir_mestre", { _mesa_id: mesaId, _novo_mestre: jogador.userId });

    const r = await mestre.client.rpc("virar_espectador", { _mesa_id: mesaId });
    expect(r.error).toBeNull();

    const linha = (await papeis(mesaId)).find((l) => l.user_id === mestre.userId);
    expect(linha).toMatchObject({ espectador: true, character_id: null });
  });

  it("escolher um personagem desfaz o modo espectador", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    await mestre.client.rpc("transferir_mestre", { _mesa_id: mesaId, _novo_mestre: jogador.userId });
    await mestre.client.rpc("virar_espectador", { _mesa_id: mesaId });

    const meuChar = await seedCharacter(mestre.userId);
    const r = await mestre.client.rpc("set_my_character", {
      _mesa_id: mesaId,
      _character_id: meuChar,
    });
    expect(r.error).toBeNull();

    const linha = (await papeis(mesaId)).find((l) => l.user_id === mestre.userId);
    expect(linha).toMatchObject({ espectador: false, character_id: meuChar });
  });

  it("continua valendo que ninguém pega ficha alheia", async () => {
    const { mestre, mesaId, jogador, charId } = await mesaComJogador();
    await mestre.client.rpc("transferir_mestre", { _mesa_id: mesaId, _novo_mestre: jogador.userId });

    const r = await mestre.client.rpc("set_my_character", {
      _mesa_id: mesaId,
      _character_id: charId, // personagem do outro
    });
    expect(r.error?.message ?? "").toContain("character_not_owned");
  });

  it("o roster conta quem só assiste", async () => {
    const { mestre, mesaId, jogador } = await mesaComJogador();
    await mestre.client.rpc("transferir_mestre", { _mesa_id: mesaId, _novo_mestre: jogador.userId });
    await mestre.client.rpc("virar_espectador", { _mesa_id: mesaId });

    const { data } = await jogador.client.rpc("get_mesa_roster", { _mesa_id: mesaId });
    const linha = (data as Array<{ user_id: string; espectador: boolean; role: string }>).find(
      (l) => l.user_id === mestre.userId
    );
    expect(linha).toMatchObject({ espectador: true, role: "jogador" });
  });
});
