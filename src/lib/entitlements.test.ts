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

// "Heróis de Arton" está temporariamente liberado pra todo mundo (ver
// DEV_UNLOCKED_BOOKS em entitlements.ts) enquanto o suplemento está em dev.
const DEV_BOOK = "Heróis de Arton";

describe("entitledBooks", () => {
  beforeEach(() => {
    mockUser = null;
    mockRows = [];
  });

  it("visitante deslogado vê o core + livros liberados em dev", async () => {
    expect(await entitledBooks()).toEqual([CORE_BOOK, DEV_BOOK]);
  });

  it("logado sem compras vê o core + livros liberados em dev", async () => {
    mockUser = { id: "u1" };
    expect(await entitledBooks()).toEqual([CORE_BOOK, DEV_BOOK]);
  });

  it("logado com compra vê o core, os liberados em dev e o livro comprado", async () => {
    mockUser = { id: "u1" };
    mockRows = [{ book: "Ameaças de Arton" }];
    expect(await entitledBooks()).toEqual([CORE_BOOK, DEV_BOOK, "Ameaças de Arton"]);
  });
});
