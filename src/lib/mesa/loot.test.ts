import { describe, it, expect } from "vitest";
import {
  BauSchema,
  ItemDoBauSchema,
  bauVisivelPara,
  dividirTibares,
  explicarDivisao,
  itemExisteNoCatalogo,
  itensDisponiveis,
  itensJaPegos,
  mensagemDeErroDoLoot,
  resumoDoBau,
  type BauDeEspolios,
  type ItemDoBau,
} from "./loot";

const bau = (over: Partial<BauDeEspolios> = {}): BauDeEspolios => ({
  id: "b1",
  mesa_id: "m1",
  nome: "Espólios do covil",
  tibares: 0,
  visible_to_players: false,
  created_at: "2026-08-27T10:00:00Z",
  updated_at: "2026-08-27T10:00:00Z",
  ...over,
});

const item = (over: Partial<ItemDoBau> = {}): ItemDoBau => ({
  id: "i1",
  container_id: "b1",
  item_nome: "Adaga",
  quantidade: 1,
  claimed_by: null,
  claimed_character_id: null,
  claimed_at: null,
  created_at: "2026-08-27T10:00:00Z",
  ...over,
});

const jogadores = [
  { userId: "u1", characterId: "c1", nome: "Ana" },
  { userId: "u2", characterId: "c2", nome: "Beto" },
  { userId: "u3", characterId: "c3", nome: "Carla" },
];

describe("dividirTibares", () => {
  it("divide igual quando dá certinho", () => {
    expect(dividirTibares(90, jogadores).map((q) => q.valor)).toEqual([30, 30, 30]);
    expect(dividirTibares(90, jogadores).some((q) => q.levouResto)).toBe(false);
  });

  it("o resto vai pro primeiro da lista — e só pra ele", () => {
    const q = dividirTibares(100, jogadores);
    expect(q.map((x) => x.valor)).toEqual([34, 33, 33]);
    expect(q.filter((x) => x.levouResto).map((x) => x.nome)).toEqual(["Ana"]);
    // Nada some na divisão.
    expect(q.reduce((s, x) => s + x.valor, 0)).toBe(100);
  });

  it("menos tibares que jogadores: quem está na frente leva tudo", () => {
    const q = dividirTibares(2, jogadores);
    expect(q.map((x) => x.valor)).toEqual([2, 0, 0]);
    expect(q.reduce((s, x) => s + x.valor, 0)).toBe(2);
  });

  it("um jogador só leva o bolo inteiro", () => {
    expect(dividirTibares(77, jogadores.slice(0, 1))).toEqual([
      { userId: "u1", characterId: "c1", nome: "Ana", valor: 77, levouResto: false },
    ]);
  });

  it("sem jogadores ou sem tibares não divide nada", () => {
    expect(dividirTibares(100, [])).toEqual([]);
    expect(dividirTibares(0, jogadores)).toEqual([]);
    expect(dividirTibares(-5, jogadores)).toEqual([]);
  });

  it("valor quebrado não inventa fração de tibar", () => {
    const q = dividirTibares(10.9, jogadores);
    expect(q.map((x) => x.valor)).toEqual([4, 3, 3]);
  });
});

describe("explicarDivisao", () => {
  it("avisa quem levou o resto, pra não parecer bug", () => {
    expect(explicarDivisao(dividirTibares(100, jogadores))).toBe(
      "Cada um leva T$ 33 — Ana leva T$ 34, com o resto da divisão."
    );
  });

  it("sem resto, a frase é simples", () => {
    expect(explicarDivisao(dividirTibares(90, jogadores))).toBe("Cada um leva T$ 30, sem resto.");
  });

  it("sem ninguém pra dividir, diz isso", () => {
    expect(explicarDivisao([])).toBe("Ninguém com personagem na mesa pra dividir.");
  });
});

describe("itens do baú", () => {
  const itens = [item({ id: "a" }), item({ id: "b", claimed_by: "u2" }), item({ id: "c" })];

  it("separa o que ainda dá pra pegar do que já foi", () => {
    expect(itensDisponiveis(itens).map((i) => i.id)).toEqual(["a", "c"]);
    expect(itensJaPegos(itens).map((i) => i.id)).toEqual(["b"]);
  });

  it("resume o que tem dentro", () => {
    expect(resumoDoBau(bau({ tibares: 120 }), itens)).toBe("2 itens · T$ 120");
    expect(resumoDoBau(bau({ tibares: 0 }), [item()])).toBe("1 item");
    expect(resumoDoBau(bau({ tibares: 50 }), [])).toBe("T$ 50");
    expect(resumoDoBau(bau(), [item({ claimed_by: "u1" })])).toBe("vazio");
  });
});

describe("bauVisivelPara", () => {
  it("o mestre vê o baú mesmo fechado e vazio", () => {
    expect(bauVisivelPara(bau(), [], true)).toBe(true);
  });

  it("o jogador não vê baú que o mestre não liberou", () => {
    expect(bauVisivelPara(bau({ visible_to_players: false, tibares: 100 }), [item()], false)).toBe(false);
  });

  it("liberado com item ou tibares, o jogador vê", () => {
    expect(bauVisivelPara(bau({ visible_to_players: true }), [item()], false)).toBe(true);
    expect(bauVisivelPara(bau({ visible_to_players: true, tibares: 5 }), [], false)).toBe(true);
  });

  it("baú liberado mas já esvaziado some da vista do jogador", () => {
    expect(
      bauVisivelPara(bau({ visible_to_players: true }), [item({ claimed_by: "u1" })], false)
    ).toBe(false);
  });
});

describe("validação do que o mestre digita", () => {
  it("aceita um baú com nome e tibares", () => {
    expect(BauSchema.safeParse({ nome: "Covil do ogro", tibares: 250 }).success).toBe(true);
  });

  it("recusa nome vazio e tibares negativos ou quebrados", () => {
    expect(BauSchema.safeParse({ nome: "   ", tibares: 0 }).success).toBe(false);
    expect(BauSchema.safeParse({ nome: "ok", tibares: -1 }).success).toBe(false);
    expect(BauSchema.safeParse({ nome: "ok", tibares: 1.5 }).success).toBe(false);
  });

  it("item precisa de quantidade sã", () => {
    expect(ItemDoBauSchema.safeParse({ item_nome: "Adaga", quantidade: 1 }).success).toBe(true);
    expect(ItemDoBauSchema.safeParse({ item_nome: "Adaga", quantidade: 0 }).success).toBe(false);
    expect(ItemDoBauSchema.safeParse({ item_nome: "Adaga", quantidade: 1000 }).success).toBe(false);
  });

  it("só entra no baú item que a ficha sabe receber", () => {
    expect(itemExisteNoCatalogo("Adaga")).toBe(true);
    expect(itemExisteNoCatalogo("  Adaga  ")).toBe(true);
    expect(itemExisteNoCatalogo("Espada Lendária do Nada")).toBe(false);
    expect(itemExisteNoCatalogo("")).toBe(false);
  });
});

describe("mensagemDeErroDoLoot", () => {
  it("traduz os erros dos RPCs pra frase de tela", () => {
    expect(mensagemDeErroDoLoot({ message: 'erro: item_ja_pego' })).toBe("Alguém pegou esse item primeiro.");
    expect(mensagemDeErroDoLoot({ message: "sem_personagem" })).toContain("sem personagem");
    expect(mensagemDeErroDoLoot("bau_nao_liberado")).toBe("O mestre ainda não liberou este baú.");
  });

  it("erro desconhecido não vira frase vazia", () => {
    expect(mensagemDeErroDoLoot({ message: "kaput" })).toBe("kaput");
    expect(mensagemDeErroDoLoot(null)).toBe("Não deu pra completar a ação.");
  });
});
