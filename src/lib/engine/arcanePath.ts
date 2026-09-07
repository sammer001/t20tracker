// ============================================================
// CAMINHO DO ARCANISTA — caminho, foco e linhagem viram grants
// ============================================================
// Módulo próprio (e não character.ts) porque a STORE precisa chamar isto ao
// selar a escolha, e character.ts importa a store de volta para o hook
// useDerivedCharacter — importar de lá fecharia o ciclo.

import type { Grant } from "../../types/grants";
import type { ArcanePath } from "../constants/classAbilities";

/** Id sintético do caminho — é por ele que os pré-requisitos de caminho passam. */
export const PATH_ABILITY = (path: ArcanePath) => `arcanista-caminho:${path}`;

/** Poderes que destravam as heranças seguintes da linhagem. */
export const HERANCA_APRIMORADA = "arcanista-heranca-aprimorada";
export const HERANCA_SUPERIOR = "arcanista-heranca-superior";

// Atributo-chave por caminho (livro): Bruxo e Mago usam Inteligência,
// Feiticeiro usa Carisma.
export function arcanePathGrants(
  path: ArcanePath,
  focus?: string,
  linhagem?: { lineage?: string; dragonType?: string }
): Grant[] {
  // O marcador do caminho é o que faz os pré-requisitos "Bruxo apenas",
  // "Mago apenas" e "Feiticeiro apenas" existirem: eles são checados contra
  // resolved.abilities. Sem ele, resolver a escolha por aqui apagaria o
  // marcador que as opções do ClassDef emitiam (elas são {ability, id}) e
  // Memória Súbita, Escriba Arcano e afins ficariam travados pra sempre.
  const grants: Grant[] = [{ type: "ability", abilityId: PATH_ABILITY(path) }];

  if (path === "mago") {
    grants.push(
      { type: "item", itemId: "arcana-grimorio" },
      // 4 magias no 1º nível (a tabela da classe dá 3) e +1 a cada círculo
      // novo — os círculos chegam no 5º, 9º, 13º e 17º.
      {
        type: "spell",
        bonusKnown: { byLevel: [{ min: 1, value: 1 }, { min: 5, value: 2 }, { min: 9, value: 3 }, { min: 13, value: 4 }, { min: 17, value: 5 }] },
      },
      { type: "castingAttrOverride", scope: "arcana", attr: "int" },
    );
  } else if (path === "bruxo") {
    if (focus) grants.push({ type: "item", itemId: `arcana-foco:${focus}` });
    grants.push({ type: "castingAttrOverride", scope: "arcana", attr: "int" });
  } else if (path === "feiticeiro") {
    grants.push({ type: "castingAttrOverride", scope: "arcana", attr: "cha" });
    // O Feiticeiro aprende UMA magia por nível ÍMPAR (3º, 5º, 7º…), não uma
    // por nível como a tabela da classe. A diferença é o que se desconta:
    // no 2º ele ainda tem as 3 iniciais (–1), no 4º tem 4 (–2), e assim por
    // diante — ceil((nível-1)/2) atrás do Bruxo.
    grants.push({ type: "spell", bonusKnown: { byLevel: DEFICIT_DO_FEITICEIRO } });
    grants.push(...heranca(linhagem?.lineage, linhagem?.dragonType));
  }
  return grants;
}

// nível → quanto o Feiticeiro fica atrás da tabela da classe (negativo).
const DEFICIT_DO_FEITICEIRO = Array.from({ length: 20 }, (_, i) => {
  const nivel = i + 1;
  return { min: nivel, value: -Math.ceil((nivel - 1) / 2) };
});

/**
 * As três heranças da linhagem. A básica vale já no 1º nível; a aprimorada e
 * a superior ficam atrás de um `conditional` com `hasAbility` do poder que as
 * concede (6º e 11º nível).
 *
 * Por que aqui e não nos poderes: os poderes Herança Aprimorada/Superior são
 * uma entrada só no catálogo e não têm como saber QUAL linhagem o personagem
 * tem — quem sabe é a escolha do caminho. O poder vira o portão, a linhagem
 * traz o efeito. `conditional` é avaliado num segundo passe do pipeline, com
 * o personagem já derivado, então a ordem entre nível 1 e nível 6 não importa.
 */
function heranca(lineage: string | undefined, dragonType?: string): Grant[] {
  switch (lineage) {
    case "Dracônica": {
      const tipo = dragonType?.toLowerCase();
      return [
        { type: "pv", value: { attr: "cha" } },
        // Sem o tipo escolhido não há RD que faça sentido — o PV vale de todo
        // jeito, então a herança não fica esperando a sub-escolha inteira.
        ...(tipo ? [{ type: "resistance" as const, damageType: tipo, value: 5 }] : []),
        // Aprimorada: –1 PM nas magias do tipo escolhido. O "+1 de dano por
        // dado" fica de fora — não há grant de dano-de-magia-por-dado.
        ...(tipo
          ? [
              {
                type: "conditional" as const,
                when: { hasAbility: HERANCA_APRIMORADA },
                grants: [{ type: "pmCostReduction" as const, scope: `dano:${tipo}`, value: 1 }],
              },
            ]
          : []),
        // Superior: "o DOBRO do Carisma" — a básica já somou uma vez, então
        // aqui vai a segunda. A imunidade ao tipo não tem grant (RD é número,
        // imunidade não é) e os PM temporários por abate são de mesa.
        {
          type: "conditional",
          when: { hasAbility: HERANCA_SUPERIOR },
          grants: [{ type: "pv", value: { attr: "cha" } }],
        },
      ];
    }

    case "Feérica":
      return [
        { type: "skill", skill: "Enganação" },
        {
          type: "choice",
          choiceId: "linhagem-feerica:magia",
          pick: 1,
          label: "Magia de Encantamento ou Ilusão (1º círculo)",
          options: [],
          query: { entity: "spell", circle: 1, school: ["Encantamento", "Ilusão"] },
        },
        // Aprimorada: –1 PM nas duas escolas. O "+2 na CD" fica de fora — CD
        // de magia por escola não tem grant (mesmo teto de Especialista em
        // Escola).
        {
          type: "conditional",
          when: { hasAbility: HERANCA_APRIMORADA },
          grants: [
            { type: "pmCostReduction", scope: "escola:Encantamento", value: 1 },
            { type: "pmCostReduction", scope: "escola:Ilusão", value: 1 },
          ],
        },
        // Superior: +2 Carisma. O contrapeso (ficar alquebrado quando o alvo
        // resiste) é condição de cena, não estado de ficha.
        {
          type: "conditional",
          when: { hasAbility: HERANCA_SUPERIOR },
          grants: [{ type: "attribute", attr: "cha", value: 2 }],
        },
      ];

    case "Rubra":
      return [
        {
          type: "choice",
          choiceId: "linhagem-rubra:poder",
          pick: 1,
          label: "Um poder da Tormenta",
          options: [],
          query: { entity: "power", category: ["tormenta"] },
        },
        // Aprimorada: uma magia mais barata por poder da Tormenta. Qual magia
        // é escolha do jogador a cada novo poder — fora do que um grant
        // estático expressa; fica de fora.
        //
        // Superior: +4 PM por poder da Tormenta. Este o motor expressa, com o
        // mesmo Scaled que os poderes da Tormenta já usam para escalar.
        {
          type: "conditional",
          when: { hasAbility: HERANCA_SUPERIOR },
          grants: [
            {
              type: "pm",
              value: { porOutroPoderDaCategoria: { category: "tormenta", per: 1, value: 4 } },
            },
          ],
        },
      ];

    default:
      return [];
  }
}
