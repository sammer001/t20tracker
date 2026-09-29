import { describe, it, expect, vi, afterEach } from "vitest";
import { registrarFalha } from "./log";

describe("registrarFalha", () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  afterEach(() => spy.mockClear());

  it("marca o local e mantém o erro inteiro (com stack)", () => {
    const e = new Error("boom");
    registrarFalha("ficha/vitais", e);
    expect(spy).toHaveBeenCalledWith("[ficha/vitais]", e);
  });

  it("inclui o contexto entre o local e o erro", () => {
    const e = new Error("boom");
    registrarFalha("api", e, { id: "c1" });
    expect(spy).toHaveBeenCalledWith("[api]", { id: "c1" }, e);
  });
});
