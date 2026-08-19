// ============================================================
// TESTES — Exclusão entre Poderes Concedidos (GrantedPower.excludes)
// ============================================================
// O livro descreve em prosa que Thyatis "Dom da Imortalidade" e "Dom da
// Ressurreição" não podem ser escolhidos juntos, mas nada validava isso
// até o campo `excludes` existir. Tranca aqui: (1) o catálogo modela a
// exclusão dos dois lados, (2) a store recusa escolher o segundo poder se
// o primeiro (excludente) já foi escolhido.

import { describe, it, expect, beforeEach } from "vitest";
import { GRANTED_POWERS, GRANTED_POWER_BY_ID } from "./grantedPowers";
import { useCharacterStore } from "../../store/character-store";
import type { Character } from "../../types/index";

describe("GrantedPower.excludes — catálogo", () => {
  it("Dom da Imortalidade e Dom da Ressurreição se excluem nos dois sentidos", () => {
    expect(GRANTED_POWER_BY_ID["thyatis-dom-da-imortalidade"].excludes).toContain("thyatis-dom-da-ressurreicao");
    expect(GRANTED_POWER_BY_ID["thyatis-dom-da-ressurreicao"].excludes).toContain("thyatis-dom-da-imortalidade");
  });

  it("é o único par de exclusão no catálogo hoje (varredura do livro não achou outro)", () => {
    const withExcludes = GRANTED_POWERS.filter((p) => p.excludes?.length);
    expect(withExcludes.map((p) => p.id).sort()).toEqual(
      ["thyatis-dom-da-imortalidade", "thyatis-dom-da-ressurreicao"].sort()
    );
  });
});

describe("chooseGrantedPower — exclusão bloqueia a escolha do segundo poder", () => {
  const S = () => useCharacterStore.getState();

  beforeEach(() => {
    S().clearCharacter();
    const character = {
      name: "Teste",
      race: { name: "Humano" },
      classes: [{ class: { name: "Paladino", primaryAttribute: "cha" }, classLevel: 1 }],
      level: 1,
    } as unknown as Character;
    useCharacterStore.setState({
      character,
      devotion: { godId: "thyatis", chosenPowers: [] },
    });
  });

  it("escolher Dom da Imortalidade e depois tentar Dom da Ressurreição não adiciona o segundo", () => {
    S().chooseGrantedPower("thyatis-dom-da-imortalidade");
    expect(S().devotion?.chosenPowers).toEqual(["thyatis-dom-da-imortalidade"]);

    S().chooseGrantedPower("thyatis-dom-da-ressurreicao");
    expect(S().devotion?.chosenPowers).toEqual(["thyatis-dom-da-imortalidade"]);
  });

  it("a ordem inversa também é bloqueada (relação bidirecional)", () => {
    S().chooseGrantedPower("thyatis-dom-da-ressurreicao");
    S().chooseGrantedPower("thyatis-dom-da-imortalidade");
    expect(S().devotion?.chosenPowers).toEqual(["thyatis-dom-da-ressurreicao"]);
  });

  it("desmarcar o poder escolhido libera o excludente novamente", () => {
    S().chooseGrantedPower("thyatis-dom-da-imortalidade");
    S().chooseGrantedPower("thyatis-dom-da-imortalidade"); // toggle off
    expect(S().devotion?.chosenPowers).toEqual([]);

    S().chooseGrantedPower("thyatis-dom-da-ressurreicao");
    expect(S().devotion?.chosenPowers).toEqual(["thyatis-dom-da-ressurreicao"]);
  });
});
