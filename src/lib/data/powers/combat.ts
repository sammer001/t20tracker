// ============================================================
// PODERES DE COMBATE — Tormenta20 JDA (livro básico, cap. 05)
// ============================================================
// Bônus passivos persistentes viram Grant[] real. Manobras/gatilhos ativos
// (custam PM por uso, trocam penalidade por bônus, ou modificam margem de
// ameaça/multiplicador de crítico — sem grant type hoje) ficam como flag
// `{ type:"ability" }` com grants:[] — o poder fica cadastrado, selecionável
// e com pré-requisitos válidos, mas o efeito mecânico só existe na descrição
// até o engine ganhar o vocabulário (ver comentários `// ponytail: ... — TODO`).

import type { Power } from "../../../types/powers";
import { ALL_SKILLS } from "../../../types/grants";

const WEAPON_CHOICE_OPTIONS = [
  "espada-longa", "espada-curta", "machado", "arco-curto", "arco-longo",
  "lanca", "adaga", "martelo-de-guerra", "clava", "besta",
  "maça", "mangual", "cajado", "faca-de-combate", "alabarda",
].map((w) => ({
  type: "ability" as const,
  abilityId: `foco-em-arma:${w}`,
}));

export const COMBAT_POWERS: Power[] = [
  {
    id: "acuidade-com-arma",
    name: "Acuidade com Arma",
    description:
      "Quando usa uma arma corpo a corpo leve ou uma arma de arremesso, você pode usar sua Destreza em vez de Força nos testes de ataque e rolagens de dano.",
    category: "combat",
    prerequisites: [{ type: "attribute", attr: "dex", min: 1 }],
    // ponytail: troca de atributo em ataque/dano por categoria de arma — sem grant type; flag.
    grants: [{ type: "ability", abilityId: "acuidade-com-arma" }],
  },
  {
    id: "arma-secundaria-grande",
    name: "Arma Secundária Grande",
    description:
      "Você pode empunhar duas armas de uma mão com o poder Estilo de Duas Armas (que normalmente exige pelo menos uma arma leve).",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "estilo-de-duas-armas" }],
    grants: [{ type: "ability", abilityId: "arma-secundaria-grande" }],
  },
  {
    id: "arremesso-multiplo",
    name: "Arremesso Múltiplo",
    description:
      "Uma vez por rodada, quando faz um ataque com uma arma de arremesso, você pode gastar 1 PM para fazer um ataque adicional contra o mesmo alvo, arremessando outra arma de arremesso.",
    category: "combat",
    prerequisites: [
      { type: "attribute", attr: "dex", min: 1 },
      { type: "power", powerId: "estilo-de-arremesso" },
    ],
    // ponytail: ataque extra ativo custando PM — sem gatilho de combate modelado; flag.
    grants: [{ type: "ability", abilityId: "arremesso-multiplo" }],
  },
  {
    id: "arremesso-potente",
    name: "Arremesso Potente",
    description:
      "Quando usa uma arma de arremesso, você pode usar sua Força em vez de Destreza nos testes de ataque. Se possuir Ataque Poderoso, poderá usá-lo com armas de arremesso.",
    category: "combat",
    prerequisites: [
      { type: "attribute", attr: "str", min: 1 },
      { type: "power", powerId: "estilo-de-arremesso" },
    ],
    grants: [{ type: "ability", abilityId: "arremesso-potente" }],
  },
  {
    id: "ataque-com-escudo",
    name: "Ataque com Escudo",
    description:
      "Uma vez por rodada, se estiver empunhando um escudo e fizer a ação agredir, você pode gastar 1 PM para fazer um ataque corpo a corpo extra com o escudo, sem perder o bônus do escudo na Defesa.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "estilo-de-arma-e-escudo" }],
    grants: [{ type: "ability", abilityId: "ataque-com-escudo" }],
  },
  {
    id: "ataque-pesado",
    name: "Ataque Pesado",
    description:
      "Quando faz um ataque corpo a corpo com uma arma de duas mãos, pode pagar 1 PM: se acertar, faz uma manobra derrubar ou empurrar como ação livre, usando o resultado do ataque como teste de manobra.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "estilo-de-duas-maos" }],
    grants: [{ type: "ability", abilityId: "ataque-pesado" }],
  },
  {
    id: "ataque-poderoso",
    name: "Ataque Poderoso",
    description:
      "Sempre que faz um ataque corpo a corpo, você pode sofrer –2 no teste de ataque para receber +5 na rolagem de dano. A decisão deve ser feita antes de rolar o ataque.",
    category: "combat",
    prerequisites: [{ type: "attribute", attr: "str", min: 1 }],
    // Escolha do jogador antes de rolar o ataque: entra como habilidade ATIVA
    // (só vale com o toggle ligado), com as duas pontas do trade.
    activation: "active",
    grants: [
      { type: "attackBonus", source: { flat: -2 }, weaponGroup: "melee" },
      { type: "damageBonus", source: { flat: 5 }, weaponGroup: "melee" },
    ],
  },
  {
    id: "ataque-preciso",
    name: "Ataque Preciso",
    description:
      "Se estiver empunhando uma arma corpo a corpo em uma das mãos e nada na outra, você recebe +2 na margem de ameaça e +1 no multiplicador de crítico.",
    category: "combat",
    // Condição "uma arma, mão livre" não é gated (mesma lacuna de Estilo de
    // Uma Arma — não há condição intrínseca registrada para isso ainda).
    prerequisites: [{ type: "power", powerId: "estilo-de-uma-arma" }],
    grants: [{ type: "critModifier", rangeBonus: 2, multiplierBonus: 1 }],
  },
  {
    id: "bloqueio-com-escudo",
    name: "Bloqueio com Escudo",
    description:
      "Quando sofre dano, você pode gastar 1 PM para receber redução de dano igual ao bônus na Defesa que seu escudo fornece contra este dano. Só funciona se estiver usando um escudo.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "estilo-de-arma-e-escudo" }],
    grants: [{ type: "ability", abilityId: "bloqueio-com-escudo" }],
  },
  {
    id: "carga-de-cavalaria",
    name: "Carga de Cavalaria",
    description:
      "Quando faz uma investida montada, você causa +2d8 pontos de dano e pode continuar se movendo depois do ataque (em linha reta, até o dobro do deslocamento).",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "ginete" }],
    grants: [{ type: "ability", abilityId: "carga-de-cavalaria" }],
  },
  {
    id: "combate-defensivo",
    name: "Combate Defensivo",
    description:
      "Quando usa a ação agredir, você pode sofrer –2 em todos os testes de ataque para receber +5 na Defesa, até seu próximo turno.",
    category: "combat",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }],
    // Escolha do jogador no turno: entra como habilidade ATIVA (só vale com o
    // toggle ligado), com as duas pontas do trade — senão o +5 de Defesa valeria
    // o tempo todo, que é pior que não ter o poder.
    activation: "active",
    grants: [
      { type: "defense", value: 5 },
      { type: "attackBonus", source: { flat: -2 } },
    ],
  },
  {
    id: "derrubar-aprimorado",
    name: "Derrubar Aprimorado",
    description:
      "Você recebe +2 em testes de ataque para derrubar. Quando derruba uma criatura com essa manobra, pode gastar 1 PM para fazer um ataque extra contra ela.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "combate-defensivo" }],
    grants: [
      { type: "maneuverBonus", maneuver: "derrubar", value: 2 },
      // ponytail: ataque extra ao derrubar (1 PM, ativo) — sem grant type; flag.
      { type: "ability", abilityId: "derrubar-aprimorado" },
    ],
  },
  {
    id: "desarmar-aprimorado",
    name: "Desarmar Aprimorado",
    description:
      "Você recebe +2 em testes de ataque para desarmar. Quando desarma uma criatura, pode gastar 1 PM para arremessar a arma dela para longe.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "combate-defensivo" }],
    grants: [
      { type: "maneuverBonus", maneuver: "desarmar", value: 2 },
      // ponytail: arremessar a arma desarmada (1 PM, ativo) — sem grant type; flag.
      { type: "ability", abilityId: "desarmar-aprimorado" },
    ],
  },
  {
    id: "disparo-preciso",
    name: "Disparo Preciso",
    description:
      "Você pode fazer ataques à distância contra oponentes envolvidos em combate corpo a corpo sem sofrer a penalidade de –5 no teste de ataque.",
    category: "combat",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["estilo-de-disparo", "estilo-de-arremesso"] },
    ],
    // ponytail: remove penalidade situacional de ataque à distância — sem grant type; flag.
    grants: [{ type: "ability", abilityId: "disparo-preciso" }],
  },
  {
    id: "disparo-rapido",
    name: "Disparo Rápido",
    description:
      "Se estiver empunhando uma arma de disparo que recarregue como ação livre e gastar uma ação completa para agredir, pode fazer um ataque adicional com ela, sofrendo –2 em todos os testes de ataque até seu próximo turno.",
    category: "combat",
    prerequisites: [
      { type: "attribute", attr: "dex", min: 1 },
      { type: "power", powerId: "estilo-de-disparo" },
    ],
    // Escolha do jogador ao gastar a ação completa: entra como habilidade
    // ATIVA. O ataque extra em si não tem grant type ainda (ver header do
    // arquivo); a penalidade de -2 em todos os testes de ataque é real.
    activation: "active",
    grants: [
      { type: "attackBonus", source: { flat: -2 } },
      // ponytail: ataque adicional — sem grant type; flag.
      { type: "ability", abilityId: "disparo-rapido" },
    ],
  },
  {
    id: "empunhadura-poderosa",
    name: "Empunhadura Poderosa",
    description:
      "Ao usar uma arma de categoria de tamanho maior que a sua, a penalidade nos testes de ataque diminui de –5 para –2.",
    category: "combat",
    prerequisites: [{ type: "attribute", attr: "str", min: 3 }],
    grants: [{ type: "ability", abilityId: "empunhadura-poderosa" }],
  },
  {
    id: "encouracado",
    name: "Encouraçado",
    description:
      "Se estiver usando uma armadura pesada, você recebe +2 na Defesa. Esse bônus aumenta em +2 para cada outro poder que você possua que tenha Encouraçado como pré-requisito (Inexpugnável, Fanático).",
    category: "combat",
    prerequisites: [{ type: "proficiency", proficiencyId: "heavy-armor" }],
    grants: [{ type: "conditional", when: "armadura-pesada", grants: [{ type: "defense", value: 2 }] }],
  },
  {
    id: "esquiva",
    name: "Esquiva",
    description:
      "Você aprende a se esquivar de ataques com agilidade. +2 em Defesa e em Reflexos.",
    category: "combat",
    prerequisites: [{ type: "attribute", attr: "dex", min: 1 }],
    grants: [
      { type: "defense", value: 2 },
      { type: "skillBonus", skill: "Reflexos", value: 2 },
    ],
  },
  {
    id: "estilo-de-arma-e-escudo",
    name: "Estilo de Arma e Escudo",
    description:
      "Se você estiver usando um escudo, o bônus na Defesa que ele fornece aumenta em +2 (escudo leve +2 vira +4, pesado +3 vira +5).",
    category: "combat",
    prerequisites: [
      { type: "proficiency", proficiencyId: "shields" },
      { type: "skill", skillId: "Luta" },
    ],
    grants: [{ type: "conditional", when: "empunhando-escudo", grants: [{ type: "defense", value: 2 }] }],
  },
  {
    id: "estilo-de-arremesso",
    name: "Estilo de Arremesso",
    description:
      "Você pode sacar armas de arremesso como ação livre e recebe +2 nas rolagens de dano com elas. Com Saque Rápido, também recebe +2 nos testes de ataque com essas armas.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Pontaria" }],
    grants: [{ type: "damageBonus", source: { flat: 2 }, weaponGroup: "arremesso" }],
  },
  {
    id: "estilo-de-disparo",
    name: "Estilo de Disparo",
    description:
      "Se estiver usando uma arma de disparo, você soma sua Destreza nas rolagens de dano.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Pontaria" }],
    grants: [{ type: "damageBonus", source: { attr: "dex" }, weaponGroup: "disparo" }],
  },
  {
    id: "estilo-de-duas-armas",
    name: "Estilo de Duas Armas",
    description:
      "Se estiver empunhando duas armas (pelo menos uma leve) e fizer a ação agredir, pode fazer dois ataques, um com cada arma, sofrendo –2 em todos os testes de ataque até seu próximo turno. Com Ambidestria (qareen), não sofre a penalidade.",
    category: "combat",
    prerequisites: [
      { type: "attribute", attr: "dex", min: 2 },
      { type: "skill", skillId: "Luta" },
    ],
    grants: [{ type: "ability", abilityId: "estilo-de-duas-armas" }],
  },
  {
    id: "estilo-de-duas-maos",
    name: "Estilo de Duas Mãos",
    description:
      "Se estiver usando uma arma corpo a corpo com as duas mãos (nunca leve), você recebe +5 nas rolagens de dano.",
    category: "combat",
    prerequisites: [
      { type: "attribute", attr: "str", min: 2 },
      { type: "skill", skillId: "Luta" },
    ],
    grants: [{ type: "damageBonus", source: { flat: 5 }, weaponGroup: "duas-maos" }],
  },
  {
    id: "estilo-de-uma-arma",
    name: "Estilo de Uma Arma",
    description:
      "Se estiver usando uma arma corpo a corpo em uma das mãos e nada na outra, você recebe +2 na Defesa e +2 nos testes de ataque com essa arma (exceto ataques desarmados).",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Luta" }],
    // ponytail: bônus condicionado a "mão livre" — sem condição intrínseca modelada; flag.
    grants: [{ type: "ability", abilityId: "estilo-de-uma-arma" }],
  },
  {
    id: "estilo-desarmado",
    name: "Estilo Desarmado",
    description:
      "Seus ataques desarmados causam 1d6 pontos de dano e podem causar dano letal ou não letal, sem penalidades.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Luta" }],
    grants: [
      { type: "unarmedDamage", byLevel: [{ min: 1, dice: "1d6" }] },
      { type: "ability", abilityId: "estilo-desarmado" },
    ],
  },
  {
    id: "fanatico",
    name: "Fanático",
    description:
      "Seu deslocamento não é reduzido por usar armaduras pesadas. Também conta para o bônus escalar de Encouraçado (+2 Defesa adicional).",
    category: "combat",
    prerequisites: [
      { type: "level", min: 12 },
      { type: "power", powerId: "encouracado" },
    ],
    grants: [{ type: "conditional", when: "armadura-pesada", grants: [{ type: "defense", value: 2 }] }],
    // ponytail: ignorar penalidade de deslocamento de armadura — movement.ignoreLoadPenalty
    // só cobre excesso de carga, não armadura; grant type novo (ignoreArmorPenalty) — TODO.
  },
  {
    id: "finta-aprimorada",
    name: "Finta Aprimorada",
    description:
      "Você recebe +2 em testes de Enganação para fintar e pode fintar como ação de movimento (em vez de ação padrão).",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Enganação" }],
    grants: [{ type: "skillBonus", skill: "Enganação", value: 2 }],
  },
  {
    id: "foco-em-arma",
    name: "Foco em Arma",
    description:
      "Escolha uma arma com a qual você seja proficiente. Você recebe +2 em testes de ataque com ela.",
    category: "combat",
    prerequisites: [{ type: "proficiency", proficiencyId: "martial-weapons" }],
    grants: [
      { type: "choice", choiceId: "foco-em-arma:alvo", pick: 1, options: WEAPON_CHOICE_OPTIONS },
    ],
  },
  {
    id: "ginete",
    name: "Ginete",
    description:
      "Você passa automaticamente em testes de Cavalgar para não cair da montaria quando sofre dano. Não sofre penalidades para atacar à distância ou lançar magias quando montado.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Cavalgar" }],
    grants: [{ type: "ability", abilityId: "ginete" }],
  },
  {
    id: "inexpugnavel",
    name: "Inexpugnável",
    description:
      "Se estiver usando uma armadura pesada, você recebe +2 em todos os testes de resistência. Também conta para o bônus escalar de Encouraçado (+2 Defesa adicional).",
    category: "combat",
    prerequisites: [
      { type: "level", min: 6 },
      { type: "power", powerId: "encouracado" },
    ],
    grants: [
      {
        type: "conditional",
        when: "armadura-pesada",
        grants: [
          { type: "defense", value: 2 },
          { type: "skillBonus", skill: "Fortitude", value: 2 },
          { type: "skillBonus", skill: "Reflexos", value: 2 },
          { type: "skillBonus", skill: "Vontade", value: 2 },
        ],
      },
    ],
  },
  {
    id: "mira-apurada",
    name: "Mira Apurada",
    description:
      "Quando usa a ação mirar, você recebe +2 em testes de ataque à distância e +2 na margem de ameaça com ataques à distância, até o fim do turno.",
    category: "combat",
    activation: "active",
    prerequisites: [
      { type: "attribute", attr: "wis", min: 1 },
      { type: "power", powerId: "disparo-preciso" },
    ],
    grants: [
      { type: "attackBonus", source: { flat: 2 }, weaponGroup: "ranged" },
      { type: "critModifier", rangeBonus: 2, weaponGroup: "ranged" },
      { type: "ability", abilityId: "mira-apurada" },
    ],
  },
  {
    id: "piqueiro",
    name: "Piqueiro",
    description:
      "Se estiver empunhando uma arma alongada, uma vez por rodada, sempre que um inimigo entrar voluntariamente em seu alcance corpo a corpo, pode gastar 1 PM para fazer um ataque corpo a corpo contra ele. Se o oponente investiu, o ataque causa dois dados de dano extra do mesmo tipo.",
    category: "combat",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "piqueiro" }],
  },
  {
    id: "presenca-aterradora",
    name: "Presença Aterradora",
    description:
      "Você pode gastar uma ação padrão e 1 PM para assustar todas as criaturas à sua escolha em alcance curto (teste oposto de Intimidação vs Vontade).",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Intimidação" }],
    grants: [{ type: "ability", abilityId: "presenca-aterradora" }],
  },
  {
    id: "proficiencia",
    name: "Proficiência",
    description:
      "Escolha uma proficiência: armas marciais, armas de fogo, armaduras pesadas, escudos ou armas exóticas (se já for proficiente em armas marciais).",
    category: "combat",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "proficiencia:alvo",
        pick: 1,
        options: [
          { type: "proficiency", proficiencyId: "martial-weapons" },
          { type: "proficiency", proficiencyId: "firearms" },
          { type: "proficiency", proficiencyId: "heavy-armor" },
          { type: "proficiency", proficiencyId: "shields" },
          { type: "proficiency", proficiencyId: "exotic-weapons" },
        ],
      },
    ],
  },
  {
    id: "quebrar-aprimorado",
    name: "Quebrar Aprimorado",
    description:
      "Você recebe +2 em testes de ataque para quebrar. Quando reduz os PV de uma arma a 0 ou menos, pode gastar 1 PM para um ataque extra contra o usuário dela (dados rolados novamente).",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "ataque-poderoso" }],
    grants: [
      { type: "maneuverBonus", maneuver: "quebrar", value: 2 },
      // ponytail: ataque extra ao quebrar arma (1 PM, ativo) — sem grant type; flag.
      { type: "ability", abilityId: "quebrar-aprimorado" },
    ],
  },
  {
    id: "reflexos-de-combate",
    name: "Reflexos de Combate",
    description:
      "Você ganha uma ação de movimento extra no seu primeiro turno de cada combate.",
    category: "combat",
    prerequisites: [{ type: "attribute", attr: "dex", min: 1 }],
    grants: [{ type: "ability", abilityId: "reflexos-de-combate" }],
  },
  {
    id: "saque-rapido",
    name: "Saque Rápido",
    description:
      "Você recebe +2 em Iniciativa e pode sacar ou guardar itens como ação livre. A ação para recarregar armas de disparo diminui em uma categoria.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Iniciativa" }],
    grants: [{ type: "skillBonus", skill: "Iniciativa", value: 2 }],
  },
  {
    id: "trespassar",
    name: "Trespassar",
    description:
      "Quando faz um ataque corpo a corpo e reduz os PV do alvo a 0 ou menos, pode gastar 1 PM para um ataque adicional contra outra criatura dentro do seu alcance.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "ataque-poderoso" }],
    grants: [{ type: "ability", abilityId: "trespassar" }],
  },
  {
    id: "vitalidade",
    name: "Vitalidade",
    description: "Você recebe +1 PV por nível de personagem e +2 em Fortitude.",
    category: "combat",
    prerequisites: [{ type: "attribute", attr: "con", min: 1 }],
    grants: [
      { type: "pv", value: { porNivel: 1 } },
      { type: "skillBonus", skill: "Fortitude", value: 2 },
    ],
  },
  {
    id: "veneficio",
    name: "Venefício",
    description:
      "Quando usa um veneno, você não corre risco de se envenenar acidentalmente. A CD para resistir aos seus venenos aumenta em +2.",
    category: "combat",
    // Livro exige treinado em Ofício (alquimista); sub-especialização de Ofício
    // não é modelada — aproximado por treinamento em Ofício.
    prerequisites: [{ type: "skill", skillId: "Ofício" }],
    grants: [{ type: "ability", abilityId: "veneficio" }],
  },
  // ── Heróis de Arton, cap. 02 — novos poderes de combate ─────
  // Muitos desta leva são "gasta X PM ao acertar/errar um ataque": mecânica
  // ativa e reativa, sem grant possível hoje (mesmo teto do resto do catálogo).
  // Os passivos e incondicionais viram Grant de verdade.
  {
    id: "arremesso-devastador",
    name: "Arremesso Devastador",
    description:
      "Quando faz um ataque à distância com uma arma de arremesso, você pode gastar 1 PM. Se acertar, além do dano você faz uma manobra derrubar ou empurrar contra o alvo, usando o resultado do ataque como o teste de manobra.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "arremesso-potente" }],
    grants: [],
  },
  {
    id: "ataque-com-o-cabo",
    name: "Ataque com o Cabo",
    description:
      "Uma vez por rodada, quando usa a ação agredir empunhando uma arma alongada, você pode gastar 1 PM para fazer um ataque extra com o cabo da arma (dano 1d6 de impacto, crítico x2).",
    category: "combat",
    // ponytail: o livro pede Estilo de Arma Longa, que ainda não existe no
    // catálogo — referenciar um id inexistente travaria o poder para sempre.
    prerequisites: [],
    grants: [],
  },
  {
    id: "ataque-em-arco",
    name: "Ataque em Arco",
    description:
      "Quando faz um ataque corpo a corpo, você pode gastar 2 PM para que ele acerte até três criaturas adjacentes entre si em seu alcance (um único teste de ataque comparado à Defesa de cada uma).",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Luta" }, { type: "level", min: 4 }],
    grants: [],
  },
  {
    id: "bravura-indomita",
    name: "Bravura Indômita",
    description:
      "Se estiver adjacente a dois ou mais inimigos aptos a atacá-lo, você recebe +2 em testes de ataque e na margem de ameaça.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Vontade" }],
    grants: [
      {
        type: "conditional",
        when: "cercado-por-inimigos",
        grants: [
          { type: "attackBonus", source: { flat: 2 } },
          { type: "critModifier", rangeBonus: 2 },
        ],
      },
    ],
  },
  {
    id: "briga-de-rua",
    name: "Briga de Rua",
    description:
      "Uma vez por rodada, quando faz uma finta, você pode gastar 1 PM. Se vencer o teste oposto, além dos efeitos de fintar, pode fazer um ataque desarmado contra o alvo como ação livre, causando +2d6 pontos de dano.",
    category: "combat",
    prerequisites: [{ type: "powerAnyOf", powerIds: ["estilo-desarmado", "briga"] }],
    grants: [],
  },
  {
    id: "chuva-de-golpes",
    name: "Chuva de Golpes",
    description:
      "Quando ataca com duas armas empunhadas usando o poder Estilo de Duas Armas, você pode fazer um ataque desarmado adicional.",
    category: "combat",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["estilo-desarmado", "briga"] },
      { type: "power", powerId: "estilo-de-duas-armas" },
    ],
    grants: [],
  },
  {
    id: "catafractario",
    name: "Catafractário",
    description:
      "Se estiver montado e vestindo armadura pesada, você recebe +1 na Defesa por nível de parceiro de sua montaria.",
    category: "combat",
    prerequisites: [
      { type: "power", powerId: "encouracado" },
      { type: "power", powerId: "ginete" },
    ],
    grants: [],
    // ponytail: escala pelo NÍVEL DO PARCEIRO (iniciante/veterano/mestre), que
    // não é um valor derivado da ficha — Scaled não alcança companheiros.
  },
  {
    id: "contra-ataque",
    name: "Contra-Ataque",
    description:
      "Uma vez por rodada, se uma criatura atacá-lo e errar, você pode gastar 2 PM para fazer um ataque corpo a corpo contra essa criatura.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "combate-defensivo" }],
    grants: [],
  },
  {
    id: "coragem-aguerrida",
    name: "Coragem Aguerrida",
    description:
      "Quando estiver com metade ou menos de seus PV totais, você recebe +2 em testes de perícia e na Defesa.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Vontade" }],
    grants: [
      {
        type: "conditional",
        when: "ferido",
        grants: [
          { type: "skillBonus", skill: ALL_SKILLS, value: 2 },
          { type: "defense", value: 2 },
        ],
      },
    ],
  },
  {
    id: "corte-lacerante",
    name: "Corte Lacerante",
    description:
      "Quando ataca com uma arma corpo a corpo de corte, você pode gastar 2 PM. Se acertar, causa +1d10 pontos de dano e o alvo fica sangrando.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Luta" }],
    grants: [],
  },
  {
    id: "defesa-armada",
    name: "Defesa Armada",
    description:
      "Sua arma é tão grande que funciona como um escudo. Se estiver usando uma arma corpo a corpo de duas mãos, você recebe +2 na Defesa e em Fortitude.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "estilo-de-duas-maos" }],
    grants: [
      {
        type: "conditional",
        when: "empunhando-duas-maos",
        grants: [
          { type: "defense", value: 2 },
          { type: "skillBonus", skill: "Fortitude", value: 2 },
        ],
      },
    ],
  },
  {
    id: "encastelado",
    name: "Encastelado",
    description:
      "Se estiver usando uma armadura pesada, você recebe redução de dano 2. Essa RD aumenta em +1 para cada outro poder que você possua que tenha Encouraçado como pré-requisito.",
    category: "combat",
    prerequisites: [
      { type: "power", powerId: "encouracado" },
      { type: "level", min: 5 },
    ],
    grants: [
      {
        type: "conditional",
        when: "armadura-pesada",
        grants: [{ type: "resistance", damageType: "geral", value: 2 }],
      },
    ],
    // ponytail: a escala "+1 por outro poder com Encouraçado como pré-requisito"
    // pede contagem por PRÉ-REQUISITO; Scaled só conta por categoria de poder.
  },
  {
    id: "escudo-heroico",
    name: "Escudo Heroico",
    description:
      "Você pode empunhar e soltar seu escudo como ação livre e, quando ataca com ele, pode tratá-lo como arma de arremesso com alcance curto. Ao arremessá-lo, pode gastar 1 PM para que ele retorne à sua mão ou ricocheteie contra outro alvo (–5 cumulativo).",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "ataque-com-escudo" }],
    grants: [],
  },
  {
    id: "estocada-pungente",
    name: "Estocada Pungente",
    description:
      "Quando ataca com uma arma corpo a corpo de perfuração, você pode gastar 2 PM. Se acertar, o alvo sofre –5 em rolagens de dano por 1 rodada.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Luta" }],
    grants: [],
  },
  {
    id: "estudar-o-adversario",
    name: "Estudar o Adversário",
    description:
      "Na primeira vez na rodada em que erra um ataque, você recebe um bônus cumulativo de +2 em testes de ataque contra o mesmo alvo até o fim da cena.",
    category: "combat",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }],
    grants: [],
  },
  {
    id: "firula-inspiradora",
    name: "Firula Inspiradora",
    description:
      "Você pode gastar uma ação de movimento e 1 PM para realizar uma firula. Faça um teste de Atuação (CD 10). Se passar, recebe +1 em testes de perícia e na Defesa, +1 adicional para cada 10 pontos acima da CD, até o início do seu próximo turno.",
    category: "combat",
    prerequisites: [],
    grants: [],
  },
  {
    id: "matador-de-monstros",
    name: "Matador de Monstros",
    description:
      "Você recebe +1d10 nas rolagens de dano contra criaturas de tamanho Grande ou maior, e essas criaturas não recebem bônus por tamanho em testes de manobras de combate contra você.",
    category: "combat",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [
      {
        type: "conditional",
        when: "alvo-muito-maior",
        grants: [{ type: "damageDice", byLevel: [{ min: 1, dice: "1d10" }] }],
      },
    ],
  },
  {
    id: "mobilidade",
    name: "Mobilidade",
    description:
      "Quando usa a ação movimentar-se e percorre pelo menos 6m, você recebe +2 em testes de ataque e na Defesa até o início do seu próximo turno.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "esquiva" }],
    grants: [
      {
        type: "conditional",
        when: "apos-mover-6m",
        grants: [
          { type: "attackBonus", source: { flat: 2 } },
          { type: "defense", value: 2 },
        ],
      },
    ],
  },
  {
    id: "na-mosca",
    name: "Na Mosca",
    description:
      "Se fizer um ataque à distância, você pode gastar 1 PM. Se acertar, causa um dado extra de dano do mesmo tipo (por exemplo, com uma besta pesada, causa +1d12).",
    category: "combat",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["estilo-de-disparo", "estilo-de-arremesso"] },
    ],
    grants: [],
  },
  {
    id: "pancada-estonteante",
    name: "Pancada Estonteante",
    description:
      "Quando ataca com uma arma corpo a corpo de impacto, você pode gastar 2 PM. Se acertar, o alvo fica desprevenido por uma rodada.",
    category: "combat",
    prerequisites: [{ type: "skill", skillId: "Luta" }],
    grants: [],
  },
  {
    id: "precisao-letal",
    name: "Precisão Letal",
    description: "A margem de ameaça de seus ataques aumenta em +1.",
    category: "combat",
    prerequisites: [{ type: "level", min: 11 }],
    grants: [{ type: "critModifier", rangeBonus: 1 }],
  },
  {
    id: "sanguinario",
    name: "Sanguinário",
    description:
      "Sempre que você causar 10 ou mais pontos de dano em um ou mais inimigos, recebe um bônus cumulativo de +1 em rolagens de dano até o fim da cena (limitado pela sua Força).",
    category: "combat",
    prerequisites: [],
    grants: [],
  },
  {
    id: "sentinela-implacavel",
    name: "Sentinela Implacável",
    description:
      "Uma vez por rodada, se estiver empunhando uma arma de disparo carregada e um inimigo se mover dentro do alcance da arma, você pode gastar 2 PM para fazer um ataque contra essa criatura.",
    category: "combat",
    prerequisites: [
      { type: "attribute", attr: "wis", min: 1 },
      { type: "skill", skillId: "Iniciativa" },
      { type: "skill", skillId: "Percepção" },
      { type: "power", powerId: "estilo-de-disparo" },
    ],
    grants: [],
  },
  {
    id: "sequencia-de-golpes",
    name: "Sequência de Golpes",
    description:
      "Quando você acerta um ataque corpo a corpo em uma criatura, recebe um bônus cumulativo de +1 em testes de ataque e rolagens de dano contra a mesma criatura nesse turno (limitado pela sua Força).",
    category: "combat",
    prerequisites: [],
    grants: [],
  },
  {
    id: "truque-da-mao-lesta",
    name: "Truque da Mão Lesta",
    description:
      "Se estiver usando uma arma corpo a corpo em uma mão e nada na outra, você pode trocar a arma de mãos para confundir um inimigo adjacente. Ele fica desprevenido até o fim do seu turno e, se você acertá-lo nesse turno, seu dano com a arma aumenta em dois passos. Uma vez por inimigo em cada cena.",
    category: "combat",
    prerequisites: [{ type: "power", powerId: "estilo-de-uma-arma" }],
    grants: [],
  },
];
