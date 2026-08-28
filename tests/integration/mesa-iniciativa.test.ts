import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

// A ordem de turno é pública dentro da mesa e privativa do mestre pra escrever.
// E ela tem uma consequência fora do combate: é a iniciativa que decide quem
// leva o resto na divisão de tibares do baú.

async function mesaComDois() {
  const mestre = await userClient("mestre@test.dev");
  const criada = await mestre.client.rpc("create_mesa", { name: "Aventura" });
  const mesaId = criada.data.id as string;
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
  const code = data!.invite_code as string;

  const primeiro = await userClient("primeiro@test.dev");
  const charPrimeiro = await seedCharacter(primeiro.userId);
  await primeiro.client.rpc("join_mesa", { code, character_id: charPrimeiro });

  const segundo = await userClient("segundo@test.dev");
  const charSegundo = await seedCharacter(segundo.userId);
  await segundo.client.rpc("join_mesa", { code, character_id: charSegundo });

  return { mestre, mesaId, primeiro, charPrimeiro, segundo, charSegundo };
}

async function tibaresDe(charId: string) {
  const { data } = await admin.from("characters").select("creation_state").eq("id", charId).single();
  return ((data?.creation_state ?? {}) as { tibares?: number }).tibares ?? 0;
}

describe("iniciativa: quem monta e quem vê", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("o mestre monta a ordem e conduz o turno", async () => {
    const { mestre, mesaId } = await mesaComDois();

    const entrada = await mestre.client
      .from("mesa_iniciativa_entradas")
      .insert({ mesa_id: mesaId, nome: "Ogro", valor: 14 })
      .select("id")
      .single();
    expect(entrada.error).toBeNull();

    const estado = await mestre.client
      .from("mesa_iniciativa")
      .upsert({ mesa_id: mesaId, rodada: 2, turno_de: entrada.data!.id });
    expect(estado.error).toBeNull();

    const { data } = await mestre.client
      .from("mesa_iniciativa")
      .select("rodada, turno_de")
      .eq("mesa_id", mesaId)
      .single();
    expect(data).toEqual({ rodada: 2, turno_de: entrada.data!.id });
  });

  it("o jogador vê a ordem, mas não mexe nela", async () => {
    const { mestre, mesaId, primeiro } = await mesaComDois();
    const entrada = await mestre.client
      .from("mesa_iniciativa_entradas")
      .insert({ mesa_id: mesaId, nome: "Ogro", valor: 14 })
      .select("id")
      .single();

    expect((await primeiro.client.from("mesa_iniciativa_entradas").select("id")).data ?? []).toHaveLength(1);

    await primeiro.client
      .from("mesa_iniciativa_entradas")
      .update({ valor: 99 })
      .eq("id", entrada.data!.id);
    await primeiro.client.from("mesa_iniciativa_entradas").delete().eq("id", entrada.data!.id);
    const { data: intacta } = await admin
      .from("mesa_iniciativa_entradas")
      .select("valor")
      .eq("id", entrada.data!.id)
      .single();
    expect(intacta?.valor).toBe(14);

    const inventou = await primeiro.client
      .from("mesa_iniciativa_entradas")
      .insert({ mesa_id: mesaId, nome: "Meu bônus", valor: 100 });
    expect(inventou.error).not.toBeNull();
  });

  it("estranho à mesa não vê a ordem de turno", async () => {
    const { mestre, mesaId } = await mesaComDois();
    await mestre.client.from("mesa_iniciativa_entradas").insert({ mesa_id: mesaId, nome: "Ogro", valor: 14 });
    const estranho = await userClient("estranho@test.dev");
    expect((await estranho.client.from("mesa_iniciativa_entradas").select("id")).data ?? []).toHaveLength(0);
  });

  it("o banco recusa valor fora da faixa", async () => {
    const { mestre, mesaId } = await mesaComDois();
    const r = await mestre.client
      .from("mesa_iniciativa_entradas")
      .insert({ mesa_id: mesaId, nome: "Trapaça", valor: 999 });
    expect(r.error).not.toBeNull();
  });
});

describe("iniciativa manda no resto da divisão de tibares", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("com combate rolando, o resto vai pra maior iniciativa — não pra quem entrou antes", async () => {
    const { mestre, mesaId, charPrimeiro, charSegundo } = await mesaComDois();
    // O SEGUNDO a entrar na campanha tira a iniciativa mais alta.
    await mestre.client.from("mesa_iniciativa_entradas").insert([
      { mesa_id: mesaId, nome: "Primeiro", valor: 5, character_id: charPrimeiro },
      { mesa_id: mesaId, nome: "Segundo", valor: 20, character_id: charSegundo },
    ]);

    const bau = await mestre.client
      .from("mesa_loot_containers")
      .insert({ mesa_id: mesaId, nome: "Espólios", tibares: 101 })
      .select("id")
      .single();
    const r = await mestre.client.rpc("dividir_tibares_do_loot", { _container_id: bau.data!.id });
    expect(r.error).toBeNull();

    const linhas = r.data as Array<{ character_id: string; valor: number; levou_resto: boolean }>;
    expect(linhas.find((l) => l.levou_resto)?.character_id).toBe(charSegundo);
    expect(await tibaresDe(charSegundo)).toBe(51);
    expect(await tibaresDe(charPrimeiro)).toBe(50);
  });

  it("sem combate, continua valendo a ordem de entrada na campanha", async () => {
    const { mestre, mesaId, charPrimeiro } = await mesaComDois();
    const bau = await mestre.client
      .from("mesa_loot_containers")
      .insert({ mesa_id: mesaId, nome: "Espólios", tibares: 101 })
      .select("id")
      .single();
    const r = await mestre.client.rpc("dividir_tibares_do_loot", { _container_id: bau.data!.id });
    const linhas = r.data as Array<{ character_id: string; levou_resto: boolean }>;
    expect(linhas.find((l) => l.levou_resto)?.character_id).toBe(charPrimeiro);
  });

  it("quem está fora do combate fica atrás de quem está", async () => {
    const { mestre, mesaId, charPrimeiro, charSegundo } = await mesaComDois();
    // Só o segundo entra na ordem de turno.
    await mestre.client
      .from("mesa_iniciativa_entradas")
      .insert({ mesa_id: mesaId, nome: "Segundo", valor: 3, character_id: charSegundo });

    const bau = await mestre.client
      .from("mesa_loot_containers")
      .insert({ mesa_id: mesaId, nome: "Espólios", tibares: 101 })
      .select("id")
      .single();
    const r = await mestre.client.rpc("dividir_tibares_do_loot", { _container_id: bau.data!.id });
    const linhas = r.data as Array<{ character_id: string; levou_resto: boolean }>;
    expect(linhas.find((l) => l.levou_resto)?.character_id).toBe(charSegundo);
    expect(await tibaresDe(charPrimeiro)).toBe(50);
  });
});
