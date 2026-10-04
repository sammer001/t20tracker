// ============================================================
// TESTES — updateSession (middleware de sessão)
// ============================================================
//
// Regressão de indisponibilidade: o middleware roda em TODA rota, então
// qualquer exceção na leitura da sessão derrubava o site inteiro com 500 —
// home, /regras e até /login, que não dependem de sessão nenhuma. Falha de
// Supabase (projeto pausado, env faltando no host) tem que degradar: público
// segue servindo, privado vai pro login.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const getUser = vi.fn();
vi.mock("@supabase/ssr", () => ({
  createServerClient: (url: string, key: string) => {
    if (!url || !key) throw new Error("Your project's URL and Key are required!");
    return { auth: { getUser } };
  },
}));

const { updateSession } = await import("./middleware");

const req = (path: string) => new NextRequest(new URL(`https://t20.example${path}`));

beforeEach(() => {
  getUser.mockReset();
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://projeto.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
});

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
});

describe("updateSession — caminho feliz", () => {
  it("deixa passar rota pública sem sessão", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    expect((await updateSession(req("/regras"))).status).toBe(200);
  });

  it("manda visitante pro login em rota protegida", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const res = await updateSession(req("/mesas"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login?next=%2Fmesas");
  });

  it("Forja: a vitrine é pública, criar/editar/minha exigem login", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    expect((await updateSession(req("/forja"))).status).toBe(200);
    for (const rota of ["/forja/criar", "/forja/minha", "/forja/abc/editar"]) {
      const res = await updateSession(req(rota));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toContain("/login?next=");
    }
  });

  it("deixa passar rota protegida com sessão", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    expect((await updateSession(req("/mesas"))).status).toBe(200);
  });
});

describe("updateSession — Supabase indisponível", () => {
  it("rota pública continua servindo quando getUser lança", async () => {
    getUser.mockRejectedValue(new Error("fetch failed"));
    // Antes: a exceção subia e o Next devolvia 500 em TODA rota.
    expect((await updateSession(req("/"))).status).toBe(200);
  });

  it("rota protegida vira redirect pro login (não 500)", async () => {
    getUser.mockRejectedValue(new Error("fetch failed"));
    const res = await updateSession(req("/conta/senha"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login");
  });

  it("sem env de Supabase, público segue de pé", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect((await updateSession(req("/login"))).status).toBe(200);
    expect(getUser).not.toHaveBeenCalled();
  });

  it("sem env de Supabase, privado ainda exige login", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect((await updateSession(req("/mesas"))).status).toBe(307);
  });
});
