// src/lib/ui/pickerOptions.test.ts
import { describe, it, expect } from "vitest";
import { buildPickerOptions } from "./pickerOptions";
import type { QueryCatalogs } from "../engine/queryResolver";
import type { PendingChoice } from "../../types/grants";

const catalogs: QueryCatalogs = {
  items: {
    "Espada Longa": { name: "Espada Longa", category: "weapon", equipSlot: "mainHand", weaponCategory: "marcial", weight: 1.5, price: "70 TO" } as never,
    "Maça": { name: "Maça", category: "weapon", equipSlot: "mainHand", weaponCategory: "simples", weight: 2.5, price: "35 TO" } as never,
  },
  powers: [{ id: "pa", name: "Patrono", description: "um contato", category: "destiny", prerequisites: [], grants: [] }],
};

function choice(over: Partial<PendingChoice>): PendingChoice {
  return { choiceId: "c", pick: 1, remaining: 1, options: [], ...over };
}

describe("buildPickerOptions", () => {
  it("resolve pool dinâmica (query item) com nomes do catálogo", () => {
    const vms = buildPickerOptions(choice({ query: { entity: "item", weaponCategory: "marcial" } }), catalogs, []);
    expect(vms).toHaveLength(1);
    expect(vms[0]).toMatchObject({ id: "Espada Longa", title: "Espada Longa", state: "available", typeTag: { tone: "item" } });
  });

  it("mapeia options estáticas de perícia", () => {
    const vms = buildPickerOptions(choice({ options: [{ type: "skill", skill: "Furtividade" }] }), catalogs, []);
    expect(vms[0]).toMatchObject({ id: "Furtividade", title: "Furtividade", typeTag: { tone: "skill" } });
  });

  // Regressão: query costumava SUBSTITUIR options em vez de somar — uma
  // origem com "escolha 2: perícia X, perícia Y, ou um poder de categoria Z"
  // (ver heroi-campones/guarda/soldado em constants/origins.ts) perdia as
  // opções fixas na tela, só a query aparecia. O motor real (engine/grants.ts)
  // já soma os dois; o picker da UI tinha que fazer o mesmo.
  it("options estáticas + query somam (não substitui)", () => {
    const vms = buildPickerOptions(
      choice({
        options: [{ type: "skill", skill: "Furtividade" }],
        query: { entity: "item", weaponCategory: "marcial" },
      }),
      catalogs,
      []
    );
    const ids = vms.map((v) => v.id);
    expect(ids).toContain("Furtividade");
    expect(ids).toContain("Espada Longa");
  });

  // Regressão (poderes repetidos): um pendingChoice vindo do motor já traz a
  // query resolvida dentro de `options` (engine/grants.ts faz o mesmo merge),
  // e o picker resolvia a query DE NOVO e concatenava — todo poder de pool
  // dinâmica virava dois cards idênticos.
  it("options que já contêm o resultado da query não duplicam cards", () => {
    const vms = buildPickerOptions(
      choice({
        options: [{ type: "ability", abilityId: "pa" }],
        query: { entity: "power" },
      }),
      catalogs,
      []
    );
    expect(vms.filter((v) => v.id === "pa")).toHaveLength(1);
  });

  it("nenhum id se repete e a ordem da fonte é preservada", () => {
    const vms = buildPickerOptions(
      choice({
        pick: 2,
        options: [
          { type: "skill", skill: "Furtividade" },
          { type: "item", itemId: "Maça" },
          { type: "item", itemId: "Maça" },
        ],
        query: { entity: "item", weaponCategory: "marcial" },
      }),
      catalogs,
      []
    );
    const ids = vms.map((v) => v.id);
    expect(ids).toEqual(["Furtividade", "Maça", "Espada Longa"]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("perícia em colisão não vira um segundo card quando já está nas options", () => {
    const vms = buildPickerOptions(
      choice({ options: [{ type: "skill", skill: "Furtividade" }], collidingSkills: ["Furtividade"] }),
      catalogs,
      []
    );
    expect(vms.filter((v) => v.id === "Furtividade")).toHaveLength(1);
  });

  it("ao atingir o pick, não-selecionados ficam lockedLimit com motivo", () => {
    const vms = buildPickerOptions(
      choice({ pick: 1, options: [{ type: "skill", skill: "Furtividade" }, { type: "skill", skill: "Sobrevivência" }] }),
      catalogs,
      ["Furtividade"]
    );
    const surv = vms.find((v) => v.id === "Sobrevivência")!;
    expect(surv.state).toBe("lockedLimit");
    expect(surv.reason).toContain("limite");
    expect(vms.find((v) => v.id === "Furtividade")!.state).toBe("selected");
  });

  it("collidingSkills viram alreadyOwned anexados", () => {
    const vms = buildPickerOptions(
      choice({ options: [{ type: "skill", skill: "Furtividade" }], collidingSkills: ["Adestramento"] }),
      catalogs,
      []
    );
    const adv = vms.find((v) => v.id === "Adestramento")!;
    expect(adv.state).toBe("alreadyOwned");
    expect(adv.reason).toBe("já treinada");
  });

  it("query dinâmica + collidingSkills não duplica a perícia já treinada (bug: 'Versátil' do Humano)", () => {
    const withSkills: QueryCatalogs = {
      items: {},
      skills: {
        Furtividade: { name: "Furtividade", attr: "dex", untrained: true },
        Acrobacia: { name: "Acrobacia", attr: "dex", untrained: true },
      } as never,
    };
    const vms = buildPickerOptions(
      choice({ pick: 2, query: { entity: "skill" }, collidingSkills: ["Acrobacia"] }),
      withSkills,
      []
    );
    const acrobacia = vms.filter((v) => v.id === "Acrobacia");
    expect(acrobacia).toHaveLength(1);
    expect(acrobacia[0].state).toBe("alreadyOwned");
  });

  it("swappable vira uma opção extra clicável, ocupando 1 slot do pick (bug: 'Versátil' nunca oferecia a troca)", () => {
    const swapTo: PendingChoice["swappable"] = {
      match: "skill",
      to: { type: "choice", choiceId: "humano-versatil-poder", pick: 1, options: [], query: { entity: "power" } },
    };
    const vms = buildPickerOptions(
      choice({ pick: 2, options: [{ type: "skill", skill: "Furtividade" }], swappable: swapTo }),
      catalogs,
      []
    );
    const swapVm = vms.find((v) => v.id === "swap:humano-versatil-poder")!;
    expect(swapVm).toBeDefined();
    expect(swapVm.state).toBe("available");
    expect(swapVm.grant).toEqual(swapTo.to);
  });

  it("swap trava em lockedLimit junto com o resto quando o pick já foi atingido", () => {
    const swapTo: PendingChoice["swappable"] = {
      match: "skill",
      to: { type: "choice", choiceId: "humano-versatil-poder", pick: 1, options: [], query: { entity: "power" } },
    };
    const vms = buildPickerOptions(
      choice({ pick: 1, options: [{ type: "skill", skill: "Furtividade" }], swappable: swapTo }),
      catalogs,
      ["Furtividade"]
    );
    expect(vms.find((v) => v.id === "swap:humano-versatil-poder")!.state).toBe("lockedLimit");
  });

  it("perícia resolve descrição e atributo do catálogo de skills", () => {
    const withSkills: QueryCatalogs = {
      items: {},
      skills: { Furtividade: { name: "Furtividade", attr: "dex", untrained: true, description: "Mover-se em silêncio." } },
    };
    const [vm] = buildPickerOptions(choice({ options: [{ type: "skill", skill: "Furtividade" }] }), withSkills, []);
    expect(vm.description).toBe("Mover-se em silêncio.");
    expect(vm.typeTag?.label).toBe("Perícia · Des");
  });

  it("descrição placeholder (// ...) do catálogo não vai pra UI", () => {
    const cat: QueryCatalogs = {
      items: {},
      powers: [{ id: "sortudo", name: "Sortudo", description: "// TODO: preencher", category: "destiny", prerequisites: [], grants: [] }],
    };
    const [vm] = buildPickerOptions(choice({ options: [{ type: "ability", abilityId: "sortudo" }] }), cat, []);
    expect(vm.title).toBe("Sortudo");
    expect(vm.description).toBeUndefined();
  });

  describe("group — filtro por categoria (badge 1:1 com a categoria do poder)", () => {
    const cat: QueryCatalogs = {
      items: { "Espada Longa": { name: "Espada Longa", category: "weapon", equipSlot: "mainHand", weight: 1.5, price: "70 TO" } as never },
      skills: { Furtividade: { name: "Furtividade", attr: "dex", untrained: true, description: "" } },
      powers: [
        { id: "p-classe", name: "Poder de Classe", description: "", category: "class", prerequisites: [], grants: [] },
        { id: "p-combate", name: "Poder de Combate", description: "", category: "combat", prerequisites: [], grants: [] },
        { id: "p-destino", name: "Poder de Destino", description: "", category: "destiny", prerequisites: [], grants: [] },
        { id: "p-magia", name: "Poder de Magia", description: "", category: "magic", prerequisites: [], grants: [] },
        { id: "p-concedido", name: "Poder Concedido", description: "", category: "granted", prerequisites: [], grants: [] },
        { id: "p-tormenta", name: "Poder da Tormenta", description: "", category: "tormenta", prerequisites: [], grants: [] },
      ],
    };

    it("poder de classe → group 'classe'", () => {
      const [vm] = buildPickerOptions(choice({ options: [{ type: "ability", abilityId: "p-classe" }] }), cat, []);
      expect(vm.group).toBe("classe");
    });

    // Regressão: combate/destino/magia/concedido eram achatados num único
    // group "geral", então clicar na badge trazia 4 categorias misturadas —
    // no nível 1, os poderes de origem ("concedido") apareciam junto com os
    // gerais. Cada categoria tem a sua badge.
    it("cada categoria de poder tem a sua própria badge", () => {
      const vms = buildPickerOptions(
        choice({ options: ["p-combate", "p-destino", "p-magia", "p-concedido"].map((abilityId) => ({ type: "ability" as const, abilityId })) }),
        cat, []
      );
      expect(vms.map((v) => v.group)).toEqual(["combate", "destino", "magia", "concedido"]);
    });

    it("a etiqueta do card é o label da badge (card e filtro batem)", () => {
      const vms = buildPickerOptions(
        choice({ options: ["p-combate", "p-tormenta", "p-classe"].map((abilityId) => ({ type: "ability" as const, abilityId })) }),
        cat, []
      );
      expect(vms.map((v) => v.typeTag?.label)).toEqual(["Combate", "Tormenta", "Classe"]);
    });

    it("escolha aninhada herda a badge da categoria da sua query", () => {
      const [vm] = buildPickerOptions(
        choice({
          options: [
            { type: "choice", choiceId: "origem:poder-tormenta", pick: 1, options: [], query: { entity: "power", category: ["tormenta"] }, label: "Um poder da Tormenta a sua escolha" },
          ],
        }),
        cat, []
      );
      expect(vm.group).toBe("tormenta");
    });

    it("poder da tormenta → group 'tormenta'", () => {
      const [vm] = buildPickerOptions(choice({ options: [{ type: "ability", abilityId: "p-tormenta" }] }), cat, []);
      expect(vm.group).toBe("tormenta");
    });

    it("perícia (opção normal e collidingSkills) → group 'pericia'", () => {
      const vms = buildPickerOptions(
        choice({ options: [{ type: "skill", skill: "Furtividade" }], collidingSkills: ["Adestramento"] }),
        cat, []
      );
      expect(vms.every((v) => v.group === "pericia")).toBe(true);
    });

    it("item → group 'item'", () => {
      const [vm] = buildPickerOptions(choice({ query: { entity: "item" } }), cat, []);
      expect(vm.group).toBe("item");
    });
  });
});

// ─── Opções de MAGIA ──────────────────────────────────────────
// A tela de Orar (paladino) mostrava dez cards escritos "spell": grantView
// não tinha caso para `spell`, então caía no fallback que usa o TIPO do grant
// como título E como id. Título ilegível é o sintoma visível; o id repetido é
// o bug real — o drawer resolve a seleção com
// `allVms.find(v => v.id === id)?.grant`, então clicar em qualquer magia
// devolvia sempre a primeira da lista.

const spellCatalogs: QueryCatalogs = {
  ...catalogs,
  spells: [
    { id: "luz", name: "Luz", circle: 1, school: "Abjuração", tradition: "divina",
      descricaoResumida: "Faz um objeto emitir luz.", execution: "Ação Padrão", cost: 1 } as never,
    { id: "curar-ferimentos", name: "Curar Ferimentos", circle: 1, school: "Abjuração", tradition: "divina",
      descricaoResumida: "Cura PV de uma criatura.", execution: "Ação Padrão", cost: 1 } as never,
    { id: "bola-de-fogo", name: "Bola de Fogo", circle: 3, school: "Evocação", tradition: "arcana",
      descricaoResumida: "Explosão de fogo em área.", execution: "Ação Padrão", cost: 3 } as never,
  ],
};

describe("buildPickerOptions — magias", () => {
  it("mostra o NOME da magia, não o tipo do grant", () => {
    const vms = buildPickerOptions(
      choice({ options: [{ type: "spell", spellId: "luz" }, { type: "spell", spellId: "curar-ferimentos" }] }),
      spellCatalogs,
      []
    );
    expect(vms.map((v) => v.title)).toEqual(["Luz", "Curar Ferimentos"]);
    expect(vms.every((v) => v.title !== "spell")).toBe(true);
  });

  it("cada magia tem id próprio — senão o drawer devolve sempre a primeira", () => {
    const options = [
      { type: "spell", spellId: "luz" },
      { type: "spell", spellId: "curar-ferimentos" },
    ] as const;
    const vms = buildPickerOptions(choice({ options: [...options] as never }), spellCatalogs, []);
    expect(new Set(vms.map((v) => v.id)).size).toBe(2);
    // O caminho exato que o PendingChoicesDrawer usa para transformar a
    // seleção de volta em Grant.
    const escolhido = vms.find((v) => v.id === "curar-ferimentos")?.grant;
    expect(escolhido).toMatchObject({ type: "spell", spellId: "curar-ferimentos" });
  });

  it("etiqueta traz tradição e círculo; a descrição resume execução e custo", () => {
    const vms = buildPickerOptions(choice({ options: [{ type: "spell", spellId: "luz" }] }), spellCatalogs, []);
    // A tradição entra porque há pools que misturam as duas (Aumentar
    // Repertório do bardo, Segredos da Natureza do druida) — sem ela o
    // jogador não sabe qual card é de qual lista.
    expect(vms[0].typeTag).toEqual({ label: "Magia divina · 1º", tone: "spell" });
    expect(vms[0].description).toBe("Faz um objeto emitir luz. · Ação Padrão · 1 PM");
  });

  it("magia de tradição 'ambas' não ganha rótulo de tradição (consta das duas listas)", () => {
    const catalogoAmbas: QueryCatalogs = {
      ...spellCatalogs,
      spells: [
        { id: "aviso", name: "Aviso", circle: 1, school: "Adivinhação", tradition: "ambas",
          descricaoResumida: "Envia um aviso.", execution: "Ação Padrão", cost: 1 } as never,
      ],
    };
    const vms = buildPickerOptions(choice({ options: [{ type: "spell", spellId: "aviso" }] }), catalogoAmbas, []);
    expect(vms[0].typeTag).toEqual({ label: "Magia · 1º", tone: "spell" });
  });

  it("query de magia resolve pelo catálogo e respeita o círculo máximo", () => {
    const semTeto = buildPickerOptions(
      choice({ query: { entity: "spell", circle: 1, tradition: "divina" } }),
      spellCatalogs,
      []
    );
    expect(semTeto.map((v) => v.title).sort()).toEqual(["Curar Ferimentos", "Luz"]);
    // upToMaxCircle sem maxCircle no catálogo cai no 1º círculo (falha
    // fechada do queryResolver) — Bola de Fogo, de 3º, fica de fora.
    const comTeto = buildPickerOptions(
      choice({ query: { entity: "spell", upToMaxCircle: true } }),
      { ...spellCatalogs, maxCircle: 3 },
      []
    );
    expect(comTeto.map((v) => v.title)).toContain("Bola de Fogo");
    const teto1 = buildPickerOptions(
      choice({ query: { entity: "spell", upToMaxCircle: true } }),
      spellCatalogs,
      []
    );
    expect(teto1.map((v) => v.title)).not.toContain("Bola de Fogo");
  });

  it("options e query da MESMA magia não viram dois cards", () => {
    const vms = buildPickerOptions(
      choice({
        options: [{ type: "spell", spellId: "luz" }],
        query: { entity: "spell", circle: 1, tradition: "divina" },
      }),
      spellCatalogs,
      []
    );
    expect(vms.filter((v) => v.id === "luz")).toHaveLength(1);
  });
});

