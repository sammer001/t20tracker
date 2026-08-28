import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

// PV/PM na sala mexem na FICHA de alguém — então quem pode e até onde vai o
// número são decisões do banco, não da tela.

async function mesaComJogador() {
  const mestre = await userClient("mestre@test.dev");
  const criada = await mestre.client.rpc("create_mesa", { name: "Aventura" });
  const mesaId = criada.data.id as string;
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();

  const jogador = await userClient("jogador@test.dev");
  const charId = await seedCharacter(jogador.userId);
  await admin
    .from("characters")
    .update({ current_hp: 30, max_hp: 30, current_pm: 8, max_pm: 10 })
    .eq("id", charId);
  await jogador.client.rpc("join_mesa", {
    code: data!.invite_code as string,
    character_id: charId,
  });

  return { mestre, mesaId, jogador, charId };
}

async function vitaisDe(charId: string) {
  const { data } = await admin
    .from("characters")
    .select("current_hp, max_hp, current_pm, max_pm")
    .eq("id", charId)
    .single();
  return data as { current_hp: number; max_hp: number; current_pm: number | null; max_pm: number };
}

describe("definir_vitais", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("o mestre aplica dano na ficha do jogador da mesa dele", async () => {
    const { mestre, charId } = await mesaComJogador();

    const r = await mestre.client.rpc("definir_vitais", {
      _character_id: charId,
      _current_hp: 12,
      _current_pm: null,
    });
    expect(r.error).toBeNull();

    const v = await vitaisDe(charId);
    expect(v.current_hp).toBe(12);
    expect(v.current_pm).toBe(8); // null no parâmetro deixa como estava
  });

  it("o dono ajusta a própria ficha", async () => {
    const { jogador, charId } = await mesaComJogador();
    const r = await jogador.client.rpc("definir_vitais", {
      _character_id: charId,
      _current_hp: null,
      _current_pm: 3,
    });
    expect(r.error).toBeNull();
    expect((await vitaisDe(charId)).current_pm).toBe(3);
  });

  it("estranho não encosta na ficha alheia", async () => {
    const { charId } = await mesaComJogador();
    const estranho = await userClient("estranho@test.dev");

    const r = await estranho.client.rpc("definir_vitais", {
      _character_id: charId,
      _current_hp: 1,
      _current_pm: null,
    });
    expect(r.error?.message ?? "").toContain("sem_permissao");
    expect((await vitaisDe(charId)).current_hp).toBe(30);
  });

  it("mestre de OUTRA mesa também não — o gate é a mesa em que o personagem joga", async () => {
    const { charId } = await mesaComJogador();
    const outroMestre = await userClient("outromestre@test.dev");
    await outroMestre.client.rpc("create_mesa", { name: "Outra campanha" });

    const r = await outroMestre.client.rpc("definir_vitais", {
      _character_id: charId,
      _current_hp: 1,
      _current_pm: null,
    });
    expect(r.error?.message ?? "").toContain("sem_permissao");
  });

  it("o clamp é do banco: PV até o limiar de MORTE, PM entre 0 e o teto", async () => {
    const { mestre, charId } = await mesaComJogador();

    await mestre.client.rpc("definir_vitais", {
      _character_id: charId,
      _current_hp: -999,
      _current_pm: -50,
    });
    let v = await vitaisDe(charId);
    // 30 PV totais: morre em -15 (metade), NÃO em -30.
    expect(v.current_hp).toBe(-15);
    expect(v.current_pm).toBe(0);

    await mestre.client.rpc("definir_vitais", {
      _character_id: charId,
      _current_hp: 999,
      _current_pm: 999,
    });
    v = await vitaisDe(charId);
    expect(v.current_hp).toBe(30);
    expect(v.current_pm).toBe(10); // max_pm
  });

  it("com PV total baixo, o piso é -10 — o mínimo do livro", async () => {
    const { mestre, charId } = await mesaComJogador();
    await admin.from("characters").update({ max_hp: 12, current_hp: 12 }).eq("id", charId);

    await mestre.client.rpc("definir_vitais", {
      _character_id: charId,
      _current_hp: -999,
      _current_pm: null,
    });
    // 12 PV: a metade (-6) é menos negativa que -10, então vale -10.
    expect((await vitaisDe(charId)).current_hp).toBe(-10);
  });

  it("o roster entrega os vitais pra sala desenhar as barras", async () => {
    const { mestre, mesaId, charId } = await mesaComJogador();
    await mestre.client.rpc("definir_vitais", {
      _character_id: charId,
      _current_hp: 7,
      _current_pm: 2,
    });

    const { data } = await mestre.client.rpc("get_mesa_roster", { _mesa_id: mesaId });
    const linha = (data as Array<{ character_id: string | null; current_hp: number | null; max_hp: number | null; current_pm: number | null; max_pm: number | null }>)
      .find((l) => l.character_id === charId);
    expect(linha).toMatchObject({ current_hp: 7, max_hp: 30, current_pm: 2, max_pm: 10 });
  });
});
