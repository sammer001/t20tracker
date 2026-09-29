import { describe, it, expect } from "vitest";
import { descricaoUtil } from "./descricao";

describe("descricaoUtil", () => {
  it.each([undefined, null, "", "   ", "//", "// TODO: preencher", "  // x", "TODO", "TODO: livro", "  TODO"])(
    "%j não é descrição",
    (texto) => expect(descricaoUtil(texto)).toBeUndefined(),
  );

  it("apara o texto útil", () => {
    expect(descricaoUtil("  Você recebe +2 em Luta.  ")).toBe("Você recebe +2 em Luta.");
  });

  it("só olha o começo: TODO e // no meio do texto são conteúdo", () => {
    expect(descricaoUtil("Ataca TODOS os inimigos")).toBe("Ataca TODOS os inimigos");
    expect(descricaoUtil("Veja http://exemplo")).toBe("Veja http://exemplo");
  });
});
