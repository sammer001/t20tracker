// Testes do envelope das rotas. O que importa aqui não é o caminho feliz — é
// que os DOIS defeitos que o wrapper veio corrigir estejam de fato corrigidos:
// corpo malformado vira 400 (era 500 com stack) e exceção do handler vira 500
// sem vazar detalhe interno.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { z } from "zod";

let usuarioAtual: { id: string } | null = { id: "u1" };

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: usuarioAtual } }) },
  }),
}));

const { rotaAutenticada } = await import("./rota");

function req(body?: string, metodo = "POST") {
  return new Request("http://localhost/api/teste", {
    method: metodo,
    ...(body === undefined ? {} : { body }),
    headers: { "Content-Type": "application/json" },
  }) as unknown as Parameters<ReturnType<typeof rotaAutenticada>>[0];
}

beforeEach(() => { usuarioAtual = { id: "u1" }; });

describe("rotaAutenticada", () => {
  it("sem usuário devolve 401 com o corpo padrão", async () => {
    usuarioAtual = null;
    const r = await rotaAutenticada({}, async () => new Response("ok"))(req());
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ error: "Unauthorized" });
  });

  it("respeita o corpo de 401 declarado pela rota", async () => {
    // As rotas divergem de propósito: a tela de iniciativa mapeia códigos
    // próprios para mensagens. O wrapper não pode uniformizar por conta.
    usuarioAtual = null;
    const h = rotaAutenticada({ naoAutenticado: { error: "not_authenticated" } },
      async () => new Response("ok"));
    expect(await (await h(req())).json()).toEqual({ error: "not_authenticated" });
  });

  it("JSON malformado vira 400, não 500", async () => {
    const h = rotaAutenticada({ schema: z.object({ a: z.string() }) },
      async () => new Response("ok"));
    const r = await h(req('{"a": '));
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ error: "Corpo inválido: JSON malformado" });
  });

  it("corpo que não passa no schema vira 400 com o detalhe do zod", async () => {
    const h = rotaAutenticada({ schema: z.object({ a: z.string() }) },
      async () => new Response("ok"));
    const r = await h(req('{"a": 123}'));
    expect(r.status).toBe(400);
    expect((await r.json()).error).toHaveProperty("fieldErrors");
  });

  it("entrega ao handler o corpo já validado", async () => {
    const h = rotaAutenticada({ schema: z.object({ a: z.string() }) },
      async ({ body, user }) => Response.json({ recebido: body.a, quem: user.id }));
    expect(await (await h(req('{"a":"oi"}'))).json()).toEqual({ recebido: "oi", quem: "u1" });
  });

  it("exceção do handler vira 500 sem vazar o detalhe interno", async () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    const h = rotaAutenticada({}, async () => {
      throw new Error("constraint mesa_members_pkey violada");
    });
    const r = await h(req(undefined, "GET"));
    expect(r.status).toBe(500);
    // O nome da tabela e da constraint NÃO podem chegar ao cliente.
    expect(await r.json()).toEqual({ error: "Erro interno" });
    expect(erro).toHaveBeenCalled(); // mas vão para o log do servidor
    erro.mockRestore();
  });

  it("rota sem schema não lê o corpo (GET/DELETE)", async () => {
    const h = rotaAutenticada({}, async ({ body }) => Response.json({ body: body ?? null }));
    expect(await (await h(req(undefined, "GET"))).json()).toEqual({ body: null });
  });

  it("aguarda os params dinâmicos antes de chamar o handler", async () => {
    const h = rotaAutenticada({}, async ({ params }) => Response.json(params));
    const r = await h(req(undefined, "GET"), { params: Promise.resolve({ id: "abc" }) });
    expect(await r.json()).toEqual({ id: "abc" });
  });
});
