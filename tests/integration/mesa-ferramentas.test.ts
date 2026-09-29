import { describe, it, expect, beforeEach } from "vitest";
import { userClient, cleanMesas, admin } from "./helpers";

// Estes testes provam que as ferramentas do mestre (fase 1) são seguras no
// BANCO, não na UI: um jogador comum não escreve as regras da mesa, e nota de
// sessão é privada do AUTOR — nem o mestre da vez lê a nota de outra pessoa.

async function novaMesa(nome = "Aventura") {
  const mestre = await userClient("mestre@test.dev");
  const criada = await mestre.client.rpc("create_mesa", { name: nome });
  const mesaId = criada.data.id as string;
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
  return { mestre, mesaId, code: data!.invite_code as string };
}

async function entrarComoJogador(code: string) {
  const jogador = await userClient("jogador@test.dev");
  const r = await jogador.client.rpc("join_mesa", { code, character_id: null });
  if (r.error) throw r.error;
  return jogador;
}

describe("mesa_settings: só o mestre escreve as regras da mesa", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("o mestre grava e regrava a configuração", async () => {
    const { mestre, mesaId } = await novaMesa();

    const criou = await mestre.client
      .from("mesa_settings")
      .upsert({ mesa_id: mesaId, ausente_apos_minutos: 15, need_greed_timeout_seconds: null });
    expect(criou.error).toBeNull();

    const regravou = await mestre.client
      .from("mesa_settings")
      .upsert({ mesa_id: mesaId, ausente_apos_minutos: 3, need_greed_timeout_seconds: 45 });
    expect(regravou.error).toBeNull();

    const { data } = await mestre.client
      .from("mesa_settings")
      .select("ausente_apos_minutos, need_greed_timeout_seconds")
      .eq("mesa_id", mesaId)
      .single();
    expect(data).toEqual({ ausente_apos_minutos: 3, need_greed_timeout_seconds: 45 });
  });

  it("o jogador LÊ a configuração (a regra de presença vale pro cliente dele) mas não escreve", async () => {
    const { mestre, mesaId, code } = await novaMesa();
    await mestre.client.from("mesa_settings").upsert({ mesa_id: mesaId, ausente_apos_minutos: 10 });
    const jogador = await entrarComoJogador(code);

    const leitura = await jogador.client
      .from("mesa_settings")
      .select("ausente_apos_minutos")
      .eq("mesa_id", mesaId)
      .single();
    expect(leitura.data?.ausente_apos_minutos).toBe(10);

    // RLS não deixa a linha ser alcançada: erro OU zero linhas afetadas —
    // os dois servem, então o retorno não é conferido. O que prova o bloqueio
    // é o valor não ter mudado (abaixo). Antes havia aqui um
    // `expect(...).toBeDefined` sem os parênteses: não afirmava nada.
    await jogador.client
      .from("mesa_settings")
      .update({ ausente_apos_minutos: 120 })
      .eq("mesa_id", mesaId);
    const { data: depois } = await admin
      .from("mesa_settings")
      .select("ausente_apos_minutos")
      .eq("mesa_id", mesaId)
      .single();
    expect(depois?.ausente_apos_minutos).toBe(10);
  });

  it("estranho à mesa não lê nem cria configuração", async () => {
    const { mesaId } = await novaMesa();
    const estranho = await userClient("estranho@test.dev");

    const leitura = await estranho.client
      .from("mesa_settings")
      .select("ausente_apos_minutos")
      .eq("mesa_id", mesaId);
    expect(leitura.data ?? []).toHaveLength(0);

    const escrita = await estranho.client
      .from("mesa_settings")
      .insert({ mesa_id: mesaId, ausente_apos_minutos: 60 });
    expect(escrita.error).not.toBeNull();
  });

  it("o banco recusa valores fora da faixa, não só a tela", async () => {
    const { mestre, mesaId } = await novaMesa();
    const zero = await mestre.client
      .from("mesa_settings")
      .insert({ mesa_id: mesaId, ausente_apos_minutos: 0 });
    expect(zero.error).not.toBeNull();
  });
});

describe("mesa_notes: nota é do autor, não do cargo", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("o mestre cria, edita e lê as próprias notas", async () => {
    const { mestre, mesaId } = await novaMesa();

    const criada = await mestre.client
      .from("mesa_notes")
      .insert({ mesa_id: mesaId, author_id: mestre.userId, title: "Sessão 1", body: "o vilão fugiu" })
      .select("id, title, updated_at")
      .single();
    expect(criada.error).toBeNull();

    const editada = await mestre.client
      .from("mesa_notes")
      .update({ body: "o vilão fugiu pelo esgoto" })
      .eq("id", criada.data!.id)
      .select("body, updated_at")
      .single();
    expect(editada.data?.body).toBe("o vilão fugiu pelo esgoto");
    // trigger de updated_at: o carimbo não depende do cliente
    expect(Date.parse(editada.data!.updated_at as string)).toBeGreaterThanOrEqual(
      Date.parse(criada.data!.updated_at as string)
    );

    const lista = await mestre.client.from("mesa_notes").select("id").eq("mesa_id", mesaId);
    expect(lista.data).toHaveLength(1);
  });

  it("jogador da mesma mesa não vê nem edita a nota do mestre", async () => {
    const { mestre, mesaId, code } = await novaMesa();
    const nota = await mestre.client
      .from("mesa_notes")
      .insert({ mesa_id: mesaId, author_id: mestre.userId, title: "Segredo", body: "o traidor é o bardo" })
      .select("id")
      .single();
    const jogador = await entrarComoJogador(code);

    const leitura = await jogador.client.from("mesa_notes").select("id, body").eq("mesa_id", mesaId);
    expect(leitura.data ?? []).toHaveLength(0);

    await jogador.client.from("mesa_notes").update({ body: "hackeado" }).eq("id", nota.data!.id);
    const { data: intacta } = await admin
      .from("mesa_notes")
      .select("body")
      .eq("id", nota.data!.id)
      .single();
    expect(intacta?.body).toBe("o traidor é o bardo");

    await jogador.client.from("mesa_notes").delete().eq("id", nota.data!.id);
    const { count } = await admin
      .from("mesa_notes")
      .select("id", { count: "exact", head: true })
      .eq("id", nota.data!.id);
    expect(count).toBe(1);
  });

  it("ninguém pendura nota numa mesa de que não é membro, nem em nome de outro", async () => {
    const { mestre, mesaId } = await novaMesa();
    const estranho = await userClient("estranho@test.dev");

    const deFora = await estranho.client
      .from("mesa_notes")
      .insert({ mesa_id: mesaId, author_id: estranho.userId, title: "oi", body: "" });
    expect(deFora.error).not.toBeNull();

    const emNomeDoMestre = await estranho.client
      .from("mesa_notes")
      .insert({ mesa_id: mesaId, author_id: mestre.userId, title: "falsa", body: "" });
    expect(emNomeDoMestre.error).not.toBeNull();
  });

  it("o mestre NOVO não herda as notas do antigo — é a exceção da transferência de cargo", async () => {
    const { mestre, mesaId, code } = await novaMesa();
    await mestre.client
      .from("mesa_notes")
      .insert({ mesa_id: mesaId, author_id: mestre.userId, title: "Plano", body: "matar o dragão no ato 3" });
    const novoMestre = await entrarComoJogador(code);

    // Transferência de cargo, na mão (a feature ainda não existe).
    await admin.from("mesas").update({ mestre_id: novoMestre.userId }).eq("id", mesaId);
    await admin
      .from("mesa_members")
      .update({ role: "mestre" })
      .eq("mesa_id", mesaId)
      .eq("user_id", novoMestre.userId);

    // Ele é mestre pra tudo — inclusive escrever as regras da mesa...
    const regras = await novoMestre.client
      .from("mesa_settings")
      .upsert({ mesa_id: mesaId, ausente_apos_minutos: 7 });
    expect(regras.error).toBeNull();

    // ...menos ler a nota privada de quem passou o bastão.
    const notas = await novoMestre.client.from("mesa_notes").select("id, body").eq("mesa_id", mesaId);
    expect(notas.data ?? []).toHaveLength(0);
  });
});
