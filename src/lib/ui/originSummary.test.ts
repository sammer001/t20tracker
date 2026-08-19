// ============================================================
// TESTES — Resumo da Origem na ficha final (originSummary)
// ============================================================
// A ficha passou a exibir "o que a origem deu ao personagem". A regra que
// pode quebrar em silêncio é o RECORTE: quais choices resolvidos pertencem
// à origem (prefixo do choiceId) e como cada grant vira uma linha legível.

import { describe, it, expect } from "vitest";
import { originGrantLabel, originBenefits } from "./originSummary";
import { ORIGIN_BY_ID } from "../constants/origins";
import type { Grant } from "../../types/grants";

describe("originGrantLabel — grant escolhido → linha exibível", () => {
  it("perícia não repete o atributo-chave (a aba Perícias já mostra)", () => {
    expect(originGrantLabel({ type: "skill", skill: "Religião" })).toEqual({
      title: "Religião",
      tag: "perícia",
    });
  });

  it("poder resolve nome e descrição do catálogo", () => {
    const vm = originGrantLabel({ type: "ability", abilityId: "membro-da-igreja" });
    expect(vm?.title).toBe("Membro da Igreja");
    expect(vm?.tag).toBe("poder");
    expect(vm?.desc).toBeTruthy();
  });

  it("item resolve o nome do catálogo", () => {
    const vm = originGrantLabel({ type: "item", itemId: "Adaga" });
    expect(vm).toEqual({ title: "Adaga", tag: "item" });
  });

  it("proficiência vira linha própria", () => {
    expect(originGrantLabel({ type: "proficiency", proficiencyId: "martial-weapons" })).toEqual({
      title: "martial-weapons",
      tag: "proficiência",
    });
  });

  it("grant sem representação visual própria (bônus numérico) é omitido", () => {
    expect(originGrantLabel({ type: "attribute", attr: "str", value: 2 })).toBeNull();
  });

  it("id órfão (não existe no catálogo) cai no próprio id, não quebra", () => {
    expect(originGrantLabel({ type: "ability", abilityId: "nao-existe" })?.title).toBe("nao-existe");
  });
});

describe("originBenefits — recorte por origem", () => {
  const resolved: Record<string, Grant[]> = {
    "acolito:beneficios": [
      { type: "skill", skill: "Cura" },
      { type: "ability", abilityId: "membro-da-igreja" },
    ],
    // Choice de OUTRA origem — não pode vazar para a origem atual.
    "guarda:poder-combate": [{ type: "ability", abilityId: "esquiva" }],
    // Sub-escolha de um PODER (prefixo próprio, não da origem) — fica de fora;
    // o poder que a originou já aparece na lista de benefícios.
    "heranca:item": [{ type: "item", itemId: "Adaga" }],
  };

  it("pega só os choices prefixados pela origem atual", () => {
    const vms = originBenefits("acolito", resolved);
    expect(vms.map((v) => v.title)).toEqual(["Cura", "Membro da Igreja"]);
  });

  it("não vaza benefício de outra origem", () => {
    expect(originBenefits("guarda", resolved).map((v) => v.title)).toEqual(["Esquiva"]);
  });

  it("origem ausente → lista vazia (personagem sem origem)", () => {
    expect(originBenefits(null, resolved)).toEqual([]);
  });

  it("origem sem nada resolvido → lista vazia (ainda não escolheu)", () => {
    expect(originBenefits("acolito", {})).toEqual([]);
  });

  it("origem real do catálogo tem itens fixos exibíveis (ex.: Acólito)", () => {
    // grantedItems é exibido direto pelo componente; só garante que a fonte
    // existe e não é vazia para uma origem conhecida.
    expect(ORIGIN_BY_ID["acolito"].grantedItems.length).toBeGreaterThan(0);
  });
});

describe("sub-escolhas do poder escolhido como benefício", () => {
  it("Herança (Herdeiro) mostra o item herdado como sub-escolha", () => {
    const vms = originBenefits("herdeiro", {
      "herdeiro:beneficios": [{ type: "ability", abilityId: "heranca" }],
      "heranca:item": [{ type: "item", itemId: "Adaga" }],
    });
    expect(vms).toHaveLength(1);
    expect(vms[0].title).toBe("Herança");
    expect(vms[0].subChoices).toEqual([{ title: "Adaga", tag: "item" }]);
  });

  it("Foco em Perícia mostra a perícia escolhida", () => {
    const vms = originBenefits("membro-guilda", {
      "membro-guilda:beneficios": [{ type: "ability", abilityId: "foco-em-pericia" }],
      "foco-em-pericia:alvo": [{ type: "skill", skill: "Ladinagem" }],
    });
    expect(vms[0].subChoices).toEqual([{ title: "Ladinagem", tag: "perícia" }]);
  });

  it("Proficiência mostra a proficiência escolhida", () => {
    const vms = originBenefits("mercador", {
      "mercador:beneficios": [{ type: "ability", abilityId: "proficiencia" }],
      "proficiencia:alvo": [{ type: "proficiency", proficiencyId: "martial-weapons" }],
    });
    expect(vms[0].subChoices).toEqual([{ title: "martial-weapons", tag: "proficiência" }]);
  });

  it("poder com sub-escolha AINDA não resolvida não ganha subChoices", () => {
    const vms = originBenefits("herdeiro", {
      "herdeiro:beneficios": [{ type: "ability", abilityId: "heranca" }],
    });
    expect(vms[0].title).toBe("Herança");
    expect(vms[0].subChoices).toBeUndefined();
  });

  it("poder SEM escolha própria não ganha subChoices (não inventa nó vazio)", () => {
    const vms = originBenefits("acolito", {
      "acolito:beneficios": [{ type: "ability", abilityId: "membro-da-igreja" }],
    });
    expect(vms[0].subChoices).toBeUndefined();
  });

  it("perícia escolhida direto (não é poder) nunca tem subChoices", () => {
    const vms = originBenefits("acolito", {
      "acolito:beneficios": [{ type: "skill", skill: "Cura" }],
    });
    expect(vms[0].subChoices).toBeUndefined();
  });
});
