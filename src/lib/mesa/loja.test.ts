import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  custoTotal,
  erroDaLoja,
  formatarPreco,
  motivoDeNaoComprar,
  precoEmCentavos,
  textoDoEstoque,
  valorDeVenda,
  TAXA_RECOMPRA_PADRAO,
} from "./loja";
import { CREATION_ITEMS } from "@/lib/constants/items";

describe("precoEmCentavos", () => {
  it("lê o formato do catálogo", () => {
    expect(precoEmCentavos("70 TO")).toBe(7000);
    expect(precoEmCentavos("1000 TO")).toBe(100000);
    expect(precoEmCentavos("0 TO")).toBe(0);
  });

  it("não perde o centavo no ponto flutuante", () => {
    // 0.1 * 100 dá 10.000000000000002 em float — o round é o que salva.
    expect(precoEmCentavos("0.1 TO")).toBe(10);
    expect(precoEmCentavos("0.3 TO")).toBe(30);
    expect(precoEmCentavos("0,5")).toBe(50);
  });

  it("item sem ficha no catálogo não tem preço", () => {
    expect(precoEmCentavos("—")).toBeNull();
    expect(precoEmCentavos(undefined)).toBeNull();
    expect(precoEmCentavos("de graça")).toBeNull();
  });
});

describe("custoTotal", () => {
  it("arredonda pra cima: o lojista não dá troco de centavo", () => {
    expect(custoTotal(10, 1)).toBe(1); // uma tocha de T$ 0,1 sai por T$ 1
    expect(custoTotal(10, 5)).toBe(1);
  });

  it("comprar em lote fecha a conta redonda", () => {
    expect(custoTotal(10, 10)).toBe(1); // dez tochas: T$ 1 de verdade
    expect(custoTotal(10, 11)).toBe(2);
  });

  it("preço inteiro multiplica direto", () => {
    expect(custoTotal(7000, 3)).toBe(210);
    expect(custoTotal(7000, 0)).toBe(0);
  });
});

describe("valorDeVenda", () => {
  it("a loja paga metade do catálogo por padrão", () => {
    expect(valorDeVenda(7000, 1, TAXA_RECOMPRA_PADRAO)).toBe(35);
    expect(valorDeVenda(200, 3, TAXA_RECOMPRA_PADRAO)).toBe(3);
  });

  it("arredonda pra baixo: quinquilharia não vira dinheiro", () => {
    expect(valorDeVenda(10, 1, TAXA_RECOMPRA_PADRAO)).toBe(0);
    expect(valorDeVenda(10, 100, TAXA_RECOMPRA_PADRAO)).toBe(5);
  });

  it("o mestre pode ser generoso ou sovina", () => {
    expect(valorDeVenda(7000, 1, 100)).toBe(70);
    expect(valorDeVenda(7000, 1, 0)).toBe(0);
    // Fora da faixa não vira lucro infinito.
    expect(valorDeVenda(7000, 1, 900)).toBe(140);
  });
});

describe("formatarPreco", () => {
  it("mostra o centavo só quando existe", () => {
    expect(formatarPreco(7000)).toBe("T$ 70");
    expect(formatarPreco(120000)).toBe("T$ 1.200");
    expect(formatarPreco(10)).toBe("T$ 0,1");
    expect(formatarPreco(25)).toBe("T$ 0,25");
    expect(formatarPreco(0)).toBe("T$ 0");
  });
});

describe("motivoDeNaoComprar", () => {
  const aberta = { aberta: true };
  const adaga = { preco_centavos: 200, estoque: 3 };

  it("com loja aberta, estoque e dinheiro, deixa comprar", () => {
    expect(motivoDeNaoComprar(aberta, adaga, 2, 100)).toBeNull();
  });

  it("loja fechada vem antes de tudo", () => {
    expect(motivoDeNaoComprar({ aberta: false }, adaga, 99, 0)).toBe("fechada");
  });

  it("estoque insuficiente e bolso vazio, nessa ordem", () => {
    expect(motivoDeNaoComprar(aberta, adaga, 4, 1000)).toBe("sem_estoque");
    expect(motivoDeNaoComprar(aberta, adaga, 3, 5)).toBe("sem_dinheiro");
  });

  it("estoque ilimitado nunca esgota", () => {
    expect(motivoDeNaoComprar(aberta, { preco_centavos: 200, estoque: null }, 500, 99999)).toBeNull();
  });

  it("comprar com o dinheiro contado passa", () => {
    expect(motivoDeNaoComprar(aberta, adaga, 3, 6)).toBeNull();
    expect(motivoDeNaoComprar(aberta, adaga, 3, 5)).toBe("sem_dinheiro");
  });
});

describe("textoDoEstoque", () => {
  it("distingue ilimitado de esgotado", () => {
    expect(textoDoEstoque(null)).toBe("sempre em estoque");
    expect(textoDoEstoque(0)).toBe("esgotado");
    expect(textoDoEstoque(2)).toBe("2 em estoque");
  });
});

describe("erroDaLoja", () => {
  it("traduz o que o RPC levanta", () => {
    expect(erroDaLoja('erro: sem_tibares')).toBe("Você não tem tibares suficientes.");
    expect(erroDaLoja("boom")).toBe("boom");
  });
});

// ─── O espelho do catálogo no banco ────────────────────────────
// A tabela item_precos é gerada por scripts/gerarPrecosDoCatalogo.ts. Se
// alguém mexer no preço de um item e esquecer de regerar, a loja vende pelo
// valor do livro e paga pelo valor velho — este teste é o que impede isso.
describe("item_precos (migração gerada)", () => {
  const sql = readFileSync("supabase/migrations/20260829120000_precos_do_catalogo.sql", "utf8");

  const noBanco = new Map<string, number>();
  for (const [, nome, centavos] of sql.matchAll(/^\s{2}\('(.+?)', (\d+)\)/gm)) {
    noBanco.set(nome.replace(/''/g, "'"), Number(centavos));
  }

  const noCatalogo = new Map<string, number>();
  for (const item of Object.values(CREATION_ITEMS)) {
    const centavos = precoEmCentavos(item.price);
    if (centavos !== null) noCatalogo.set(item.name, centavos);
  }

  it("tem todos os itens com preço do catálogo", () => {
    expect(noBanco.size).toBe(noCatalogo.size);
    const faltando = [...noCatalogo.keys()].filter((nome) => !noBanco.has(nome));
    expect(faltando).toEqual([]);
  });

  it("cobra o mesmo preço que o catálogo", () => {
    const divergentes = [...noCatalogo.entries()]
      .filter(([nome, centavos]) => noBanco.get(nome) !== centavos)
      .map(([nome, centavos]) => `${nome}: catálogo ${centavos}, banco ${noBanco.get(nome)}`);
    expect(divergentes).toEqual([]);
  });
});
