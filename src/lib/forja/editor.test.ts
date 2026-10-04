import { describe, it, expect } from "vitest";
import { validarGrants } from "../engine/grantSchema";
import {
  TIPOS_GUIADOS,
  efeitoNovo,
  ehGuiado,
  gravarEfeitoGuiado,
  lerEfeitoGuiado,
  predicadoDaCondicao,
  condicaoDoPredicado,
  type CondicaoSimples,
} from "./efeitos";
import { paraGravar, rascunhoDaLinha, rascunhoVazio, verificarRascunho } from "./rascunho";
import { comConteudo, heroiDeExemplo, previa } from "./previa";
import { parseCreationStateBlob } from "../character/creationState";

// ─── Efeitos guiados ────────────────────────────────────────────

describe("efeitos guiados", () => {
  it.each(TIPOS_GUIADOS)("o efeito novo de $rotulo é válido para o motor e reconhecido como guiado", ({ tipo }) => {
    const g = efeitoNovo(tipo);
    expect(validarGrants([g]).problemas).toEqual([]);
    expect(ehGuiado(g)).toBe(true);
  });

  it("valor escalável não é guiado — editar pelo formulário não pode achatar a escala", () => {
    expect(ehGuiado({ type: "defense", value: { porNivel: 1 } })).toBe(false);
    expect(ehGuiado({ type: "attackBonus", source: { attr: "str" } })).toBe(false);
  });

  it("campo a mais também não é guiado (o formulário o apagaria)", () => {
    expect(ehGuiado({ type: "defense", value: 2, bonusType: "esquiva" })).toBe(false);
    expect(ehGuiado({ type: "movement", mode: "walk", value: 3, kind: "base" })).toBe(false);
  });

  const condicoes: CondicaoSimples[] = [
    { tipo: "escudo" },
    { tipo: "armadura" },
    { tipo: "sem-armadura" },
    { tipo: "nivel", valor: 5 },
    { tipo: "atributo", attr: "dex", valor: 3 },
  ];

  it.each(condicoes)("condição $tipo vai e volta pelo predicado", (c) => {
    expect(condicaoDoPredicado(predicadoDaCondicao(c))).toEqual(c);
  });

  it("efeito com condição vira `conditional` válido e é lido de volta", () => {
    const e = { grant: efeitoNovo("defense"), condicao: { tipo: "escudo" } as const };
    const g = gravarEfeitoGuiado(e);
    expect(validarGrants([g]).problemas).toEqual([]);
    expect(g).toEqual({ type: "conditional", when: { equipped: "escudo" }, grants: [{ type: "defense", value: 1 }] });
    expect(lerEfeitoGuiado(g)).toEqual(e);
  });

  it("condicional com dois efeitos ou predicado composto fica como avançado", () => {
    expect(lerEfeitoGuiado({
      type: "conditional", when: { equipped: "escudo" },
      grants: [{ type: "defense", value: 1 }, { type: "pv", value: 2 }],
    })).toBeNull();
    expect(lerEfeitoGuiado({
      type: "conditional", when: { all: [{ equipped: "escudo" }, { levelAtLeast: 5 }] },
      grants: [{ type: "defense", value: 1 }],
    })).toBeNull();
  });
});

// ─── Rascunho ───────────────────────────────────────────────────

describe("rascunho do editor", () => {
  it("poder: o que o editor grava é o que a leitura devolve", () => {
    const r = {
      ...rascunhoVazio("poder"),
      name: "  Pele de Pedra ",
      description: "Rocha.",
      category: "destiny" as const,
      ativo: true,
      grants: [efeitoNovo("defense")],
    };
    const g = paraGravar(r);
    expect(g).toEqual({
      kind: "poder",
      name: "Pele de Pedra",
      description: "Rocha.",
      payload: { category: "destiny", prerequisites: [], grants: [{ type: "defense", value: 1 }], activation: "active" },
    });
    const v = verificarRascunho(r);
    expect(v.problemas).toEqual([]);
    expect(v.conteudo).toMatchObject({ kind: "poder", valor: { name: "Pele de Pedra", activation: "active" } });
    // Abrir para editar reconstrói o mesmo rascunho.
    expect(paraGravar(rascunhoDaLinha(g))).toEqual(g);
  });

  it("item: só os campos da categoria vão para o banco", () => {
    const r = rascunhoVazio("item");
    r.name = "Broquel de Osso";
    r.item = { ...r.item, category: "shield", equipSlot: "offHand", damage: "1d8", defenseBonus: 2, armorPenalty: 1 };
    const { payload } = paraGravar(r);
    expect(payload).not.toHaveProperty("damage");
    expect(payload).toMatchObject({ category: "shield", defenseBonus: 2, armorPenalty: 1, armorCategory: "escudo" });
    expect(verificarRascunho(r).problemas).toEqual([]);
    expect(paraGravar(rascunhoDaLinha(paraGravar(r)))).toEqual(paraGravar(r));
  });

  it("problemas bloqueiam: nome vazio, nome do livro, efeito inválido", () => {
    expect(verificarRascunho(rascunhoVazio("poder")).problemas.join()).toMatch(/nome/);

    const item = rascunhoVazio("item");
    item.name = "Espada Longa";
    expect(verificarRascunho(item).problemas.join()).toMatch(/já existe no catálogo/);

    const poder = { ...rascunhoVazio("poder"), name: "X", grants: [{ type: "defense", value: "muito" }] };
    const v = verificarRascunho(poder);
    expect(v.problemas.join()).toMatch(/efeitos: grants\[0\]/);
  });

  it("poder ativo sem efeito ligável é barrado (nunca teria botão na ficha)", () => {
    const base = { ...rascunhoVazio("poder"), name: "Fôlego", ativo: true };
    expect(verificarRascunho({ ...base, grants: [{ type: "pv", value: 5 }] }).problemas.join()).toMatch(/poder ativo precisa/);
    expect(verificarRascunho({ ...base, grants: [{ type: "defense", value: 2 }] }).problemas).toEqual([]);
    expect(verificarRascunho({ ...base, ativo: false, grants: [{ type: "pv", value: 5 }] }).problemas).toEqual([]);
  });

  it("linha estranha do banco abre com padrões em vez de quebrar", () => {
    const r = rascunhoDaLinha({ kind: "item", name: "Coisa", description: null, payload: "lixo" });
    expect(r.item.category).toBe("gear");
    expect(r.grants).toEqual([]);
  });
});

// ─── Prévia ─────────────────────────────────────────────────────

describe("prévia", () => {
  const heroi = heroiDeExemplo();

  it("o herói de exemplo deriva (Guerreiro nível 5)", () => {
    const r = previa(heroi, { kind: "poder", valor: {
      id: "forja:x", name: "Nada", description: "", category: "combat", prerequisites: [], grants: [],
    } });
    expect(r).not.toBeNull();
    expect(r!.diferencas).toEqual([]);
  });

  it("poder: mostra PV, Defesa e perícia que mudaram", () => {
    const r = previa(heroi, { kind: "poder", valor: {
      id: "forja:x", name: "Casca Grossa", description: "", category: "combat", prerequisites: [],
      grants: [{ type: "pv", value: 5 }, { type: "defense", value: 2 }, { type: "skillBonus", skill: "Luta", value: 2 }],
    } })!;
    const rotulos = r.diferencas.map((d) => d.rotulo);
    expect(rotulos).toEqual(expect.arrayContaining(["PV", "Defesa", "Luta"]));
    const pv = r.diferencas.find((d) => d.rotulo === "PV")!;
    expect(Number(pv.depois) - Number(pv.antes)).toBe(5);
  });

  it("condição que não vale no herói não muda nada (Defesa com escudo, sem escudo)", () => {
    const r = previa(heroi, { kind: "poder", valor: {
      id: "forja:x", name: "Parede", description: "", category: "combat", prerequisites: [],
      grants: [{ type: "conditional", when: { equipped: "escudo" }, grants: [{ type: "defense", value: 2 }] }],
    } })!;
    expect(r.diferencas).toEqual([]);
  });

  it("item vai equipado no slot dele — e aí os efeitos valem", () => {
    const escudo = {
      name: "Broquel de Osso", description: "", category: "shield" as const, weight: 2, price: "",
      equipSlot: "offHand" as const, defenseBonus: 2, armorPenalty: 0, armorCategory: "escudo" as const,
      grants: [{ type: "resistance" as const, damageType: "frio", value: 5 }],
    };
    const blob = parseCreationStateBlob(comConteudo({}, { kind: "item", valor: escudo }));
    expect(blob.equippedItems.offHand?.customDef?.name).toBe("Broquel de Osso");
    const r = previa(heroi, { kind: "item", valor: escudo })!;
    const rotulos = r.diferencas.map((d) => d.rotulo);
    expect(rotulos).toEqual(expect.arrayContaining(["Defesa", "Resistência a frio"]));
  });

  it("não mexe no creationState original do herói", () => {
    const original = { extraPowers: ["esquiva"] };
    comConteudo(original, { kind: "poder", valor: {
      id: "forja:x", name: "X", description: "", category: "combat", prerequisites: [], grants: [],
    } });
    expect(original).toEqual({ extraPowers: ["esquiva"] });
  });
});
