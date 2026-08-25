// ============================================================
// TESTES — integridade dos links de habilidade
// ============================================================
// `{ type: "ability", abilityId: "x" }` para um `x` que não existe resolve
// para o VAZIO, sem erro: o poder aparece na ficha com a descrição bonita e
// não faz nada. Foi assim que 40 dos 72 poderes concedidos ficaram inertes
// sem ninguém notar — e um erro de digitação no id tem exatamente o mesmo
// sintoma (nenhum).
//
// O conjunto que resolve de verdade é o que `deriveCharacter` monta:
// ABILITY_DEFS + o id de todo poder (powerAbilityDefs).

import { describe, it, expect } from "vitest";
import { ALL_POWERS } from "../data/powers";
import { GRANTED_POWERS } from "../data/grantedPowers";
import { ABILITY_DEFS } from "../data/abilities";
import { RACE_GRANTS } from "../constants/raceGrants";
import { ORIGINS } from "../constants/origins";
import { CLASS_ABILITIES } from "../constants/classAbilities";
import type { Grant } from "../../types/grants";

const CONHECIDOS = new Set([...Object.keys(ABILITY_DEFS), ...ALL_POWERS.map((p) => p.id)]);

// Nada de marcador aqui: eu tinha classificado `foco-em-arma:<arma>` como
// "intencional, o efeito mora no poder" — e estava errado. O poder só emitia
// a escolha, sem bônus nenhum, então o efeito não morava em lugar algum.
// Hoje esses ids têm definição gerada (ver abilities.ts::ESCOLHAS_DE_ARMA) e
// entram na varredura normal, como todo o resto.

// Poderes concedidos cuja habilidade nunca foi escrita. Cada linha aqui é um
// poder que a ficha exibe e o motor ignora. A lista SÓ PODE DIMINUIR: se
// alguém adicionar um id novo sem definição, o teste falha e aponta o nome.
// Ver docs/content-gaps.md — a maioria espera vocabulário que ainda não
// existe (cura, invocação, imunidade, reação, aura, transformação).
const PENDENTES = new Set([
  "aharadak-afinidade-com-tormenta", "aharadak-percepcao-temporal",
  "aharadak-rejeicao-divina", "allihanna-descanso-natural",
  "allihanna-voz-da-natureza", "almejar-o-impossivel", "armas-da-ambicao",
  "arsenal-fe-guerreira", "ataque-piedoso",
  "azgher-fulgor-solar", "azgher-habitante-do-deserto",
  "azgher-inimigo-de-tenebra", "coragem-total", "extase-da-loucura",
  "hyninn-apostar-com-o-trapaceiro", "hyninn-forma-de-macaco",
  "kallyadranoch-aura-de-medo", "kallyadranoch-servos-do-dragao",
  "khalmyr-reparar-injustica", "linwu-kiai-divino", "marah-aura-de-paz",
  "marah-dom-da-esperanca", "megalokk-voz-dos-monstros", "nimb-poder-oculto",
  "nimb-sorte-dos-loucos", "oceano-anfibio", "oceano-mestre-dos-mares",
  "oceano-sopro-do-mar", "sszzaas-familiar-ofidico",
  "sszzaas-sangue-ofidico", "tannatoh-pesquisa-abencoada",
  "tenebra-caricia-sombria", "tenebra-zumbificar", "thwor-tropas-duyshidakk",
  "thyatis-dom-da-imortalidade", "thyatis-dom-da-profecia",
  "thyatis-dom-da-ressurreicao", "valkaria-liberdade-divina",
  "wynna-bencao-do-mana", "wynna-escudo-magico", "wynna-teurgista-mistico",
  // ── Habilidades de classe nível 1 (achadas ao ligar classAbilities.ts
  // nesta varredura — eram órfãs desde sempre, ninguém tinha notado) ──
  // "escolha +2 ataque OU +2 dano" não tem grant de opção-no-momento-do-uso.
  "guerreiro-ataque-especial",
  // Bônus de Defesa REATIVO contra um ataque específico — sem grant type.
  "guerreiro-aparar",
  // "+2 em DUAS perícias à escolha do jogador" — a sub-escolha (hasChoices/
  // choiceType:"skills") nunca chega ao pipeline de grants; nenhuma classe
  // com esse padrão resolve hoje (gap de arquitetura maior, não pontual).
  "ladino-especialista",
]);

// Coleta recursiva: choice/conditional/grantBundle também carregam grants.
function coletaIds(grants: Grant[] | undefined, out: Set<string>): void {
  for (const g of grants ?? []) {
    if (g.type === "ability") out.add(g.abilityId);
    if (g.type === "grantBundle" || g.type === "conditional") coletaIds(g.grants, out);
    if (g.type === "choice") coletaIds(g.options, out);
  }
}

// Habilidade de classe (nível 1) → grant simples { type:"ability", abilityId }
// (ver character.ts::classGrants). "arcane-path" e "spell-schools" NÃO passam
// por esse caminho — viram `choice` resolvido à parte (arcane-path usa ids
// hardcoded tipo "arcanista-caminho:bruxo" direto em character.ts; spell-schools
// nem usa abilityId) — por isso ficam de fora da varredura aqui.
function idsDeClasses(): string[] {
  return Object.values(CLASS_ABILITIES)
    .flat()
    .filter((a) => a.choiceType !== "arcane-path" && a.choiceType !== "spell-schools")
    .map((a) => a.id);
}

const FONTES: Record<string, Grant[][]> = {
  poderes: ALL_POWERS.map((p) => p.grants ?? []),
  concedidos: GRANTED_POWERS.map((p) => p.grants ?? []),
  habilidades: Object.values(ABILITY_DEFS).map((a) => a.grants ?? []),
  racas: Object.values(RACE_GRANTS),
  origens: ORIGINS.map((o) => o.grants ?? []),
  classes: idsDeClasses().map((id) => [{ type: "ability", abilityId: id } as Grant]),
};

function idsDe(fonte: string): string[] {
  const out = new Set<string>();
  for (const grants of FONTES[fonte]) coletaIds(grants, out);
  return [...out];
}

const TODOS = Object.keys(FONTES).flatMap(idsDe);

describe("links de habilidade", () => {
  it("a varredura acha referências (não passou vazia por acidente)", () => {
    expect(TODOS.length).toBeGreaterThan(100);
  });

  for (const fonte of Object.keys(FONTES)) {
    it(`${fonte}: nenhum abilityId novo sem definição`, () => {
      const quebrados = idsDe(fonte)
        .filter((id) => !CONHECIDOS.has(id))
        .filter((id) => !PENDENTES.has(id));

      expect(
        quebrados,
        `abilityId sem definição em ${fonte}. Ou escreva a habilidade em ` +
          `ABILITY_DEFS, ou (se for um id de poder) confira a grafia. ` +
          `Adicionar a PENDENTES só é aceitável para poder concedido que ` +
          `espera vocabulário novo — e a lista deveria estar encolhendo.`
      ).toEqual([]);
    });
  }
});

describe("a lista de pendentes reflete a realidade", () => {
  it("todo pendente ainda está de fato sem definição", () => {
    // Guarda contra lista podre: ao escrever a habilidade, o id tem que sair
    // daqui, senão o teste para de proteger justamente aquele caso.
    const jaResolvidos = [...PENDENTES].filter((id) => CONHECIDOS.has(id));
    expect(
      jaResolvidos,
      "estes ids já têm definição — remova-os de PENDENTES"
    ).toEqual([]);
  });

  it("todo pendente ainda é referenciado por alguém", () => {
    const referenciados = new Set(TODOS);
    const orfaos = [...PENDENTES].filter((id) => !referenciados.has(id));
    expect(orfaos, "ninguém referencia mais estes ids — remova-os").toEqual([]);
  });
});
