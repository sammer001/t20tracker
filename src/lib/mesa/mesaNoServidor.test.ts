import { describe, it, expect, vi, beforeEach } from "vitest";

// O que o Supabase devolveria pra cada tabela nesta chamada. `null` em `mesas`
// é o caso que mais importa: é o que a RLS produz pra quem não é membro.
let mesaRow: { id: string; name: string } | null = null;
let settingsRow: Record<string, unknown> | null = null;
const tabelasConsultadas: string[] = [];

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: (tabela: string) => {
      tabelasConsultadas.push(tabela);
      const chain = {
        select: () => chain,
        eq: () => chain,
        maybeSingle: async () => ({
          data: tabela === "mesas" ? mesaRow : settingsRow,
        }),
      };
      return chain;
    },
  }),
}));

const { carregarMesaDaCriacao } = await import("./mesaNoServidor");

const ID = "11111111-2222-3333-4444-555555555555";

describe("carregarMesaDaCriacao", () => {
  beforeEach(() => {
    mesaRow = { id: ID, name: "A Maldição de Vectorius" };
    settingsRow = null;
    tabelasConsultadas.length = 0;
  });

  it("sem parâmetro na URL, não consulta nada", async () => {
    expect(await carregarMesaDaCriacao(undefined)).toBeNull();
    expect(tabelasConsultadas).toEqual([]);
  });

  it("id fora do formato uuid nem chega ao banco", async () => {
    expect(await carregarMesaDaCriacao("não-é-uuid")).toBeNull();
    expect(tabelasConsultadas).toEqual([]);
  });

  it("mesa que a RLS não deixa ler vira null, sem consultar as regras dela", async () => {
    mesaRow = null;
    expect(await carregarMesaDaCriacao(ID)).toBeNull();
    expect(tabelasConsultadas).toEqual(["mesas"]);
  });

  it("mesa sem linha de configuração não restringe livro nenhum", async () => {
    const mesa = await carregarMesaDaCriacao(ID);
    expect(mesa).toEqual({ id: ID, nome: "A Maldição de Vectorius", livrosPermitidos: null });
  });

  it("devolve os livros da campanha quando o mestre restringiu", async () => {
    settingsRow = {
      ausente_apos_minutos: 5,
      need_greed_timeout_seconds: 30,
      livros_permitidos: ["Livro Básico", "Heróis de Arton"],
    };
    const mesa = await carregarMesaDaCriacao(ID);
    expect(mesa?.livrosPermitidos).toEqual(["Livro Básico", "Heróis de Arton"]);
  });

  it("lista vazia no banco não vira campanha sem conteúdo", async () => {
    settingsRow = { ausente_apos_minutos: 5, need_greed_timeout_seconds: 30, livros_permitidos: [] };
    expect((await carregarMesaDaCriacao(ID))?.livrosPermitidos).toBeNull();
  });
});
