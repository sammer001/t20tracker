import { describe, it, expect, vi, beforeEach } from "vitest";

let mockUser: { id: string } | null = null;
let mockRows: { book: string }[] = [];

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: mockUser } }) },
    from: () => ({ select: async () => ({ data: mockRows }) }),
  }),
}));

const { entitledBooks, CORE_BOOK } = await import("./entitlements");

describe("entitledBooks", () => {
  beforeEach(() => {
    mockUser = null;
    mockRows = [];
  });

  it("visitante deslogado vê só o core", async () => {
    expect(await entitledBooks()).toEqual([CORE_BOOK]);
  });

  it("logado sem compras vê só o core", async () => {
    mockUser = { id: "u1" };
    expect(await entitledBooks()).toEqual([CORE_BOOK]);
  });

  it("logado com compra vê o core mais o livro comprado", async () => {
    mockUser = { id: "u1" };
    mockRows = [{ book: "Ameaças de Arton" }];
    expect(await entitledBooks()).toEqual([CORE_BOOK, "Ameaças de Arton"]);
  });
});
