// ============================================================
// PODERES DA TORMENTA — Tormenta20 JDA (livro básico, cap. 05)
// ============================================================
// A perda de Carisma do grupo é aplicada pelo pipeline (character.ts), não
// por um Grant — ver docs/poderes-gaps-engine.md P0#2.
//
// Escalonamento "+X a cada dois outros poderes da Tormenta": os poderes
// PASSIVOS/permanentes (Antenas, Articulações Flexíveis, Carapaça, Mãos
// Membranosas, Olhos Vermelhos, Pele Corrompida) usam Scaled
// `porOutroPoderDaCategoria` (P0#1, resolvido nesta sessão) — o número real
// aparece na ficha. Os poderes ATIVOS que escalam (custam PM, duram até o
// fim da cena/turno: Empunhadura Rubra, Visco Rubro, Cuspir Enxame, Larva
// Explosiva, Asas Insetoides...) continuam como flag `ability` — a escala
// em si está resolvida, mas o TOGGLE ativo/PM ainda não tem home no motor
// (Power não carrega pmCost/type como AbilityDef; gap distinto, ver docs).
// Mecânicas sem grant type nenhum (% de chance, passo de dano, alcance,
// resistência-a-efeito-mental, dano refletido) continuam flag — ver docs.

import type { Power } from "../../../types/powers";

export const TORMENTA_POWERS: Power[] = [
  {
    id: "anatomia-insana",
    name: "Anatomia Insana",
    description:
      "Você tem 25% de chance (resultado 1 em 1d4) de ignorar o dano adicional de um acerto crítico ou ataque furtivo. A chance aumenta em +25% para cada dois outros poderes da Tormenta que possui (máx. 100% aos 7 poderes).",
    category: "tormenta",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "anatomia-insana" }],
  },
  {
    id: "antenas",
    name: "Antenas",
    description:
      "Você recebe +1 em Iniciativa, Percepção e Vontade. O bônus aumenta em +1 para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [
      { type: "skillBonus", skill: "Iniciativa", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
      { type: "skillBonus", skill: "Percepção", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
      { type: "skillBonus", skill: "Vontade", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
    ],
  },
  {
    id: "armamento-aberrante",
    name: "Armamento Aberrante",
    description:
      "Você pode gastar uma ação de movimento e 1 PM para produzir uma versão orgânica de qualquer arma corpo a corpo ou de arremesso com a qual seja proficiente; dura a cena. O dano da arma aumenta em um passo para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [{ type: "categoryCount", category: "tormenta", min: 1 }],
    grants: [{ type: "ability", abilityId: "armamento-aberrante" }],
  },
  {
    id: "articulacoes-flexiveis",
    name: "Articulações Flexíveis",
    description:
      "Você recebe +1 em Acrobacia, Furtividade e Reflexos. O bônus aumenta em +1 para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [
      { type: "skillBonus", skill: "Acrobacia", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
      { type: "skillBonus", skill: "Furtividade", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
      { type: "skillBonus", skill: "Reflexos", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
    ],
  },
  {
    id: "asas-insetoides",
    name: "Asas Insetoides",
    description:
      "Você pode gastar 1 PM para receber deslocamento de voo 9m até o fim do turno. O deslocamento aumenta em +1,5m para cada outro poder da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [{ type: "categoryCount", category: "tormenta", min: 4 }],
    grants: [{ type: "ability", abilityId: "asas-insetoides" }],
  },
  {
    id: "carapaca",
    name: "Carapaça",
    description:
      "Sua pele é recoberta por placas quitinosas: +1 na Defesa. O bônus aumenta em +1 para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [
      { type: "defense", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
    ],
  },
  {
    id: "corpo-aberrante",
    name: "Corpo Aberrante",
    description:
      "Crostas vermelhas tornam seus ataques mais perigosos: seu dano desarmado aumenta em um passo, mais um passo para cada quatro outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [{ type: "categoryCount", category: "tormenta", min: 1 }],
    // Passivo, e escala pela contagem de poderes da Tormenta — o mesmo Scaled
    // que outros poderes da categoria ja usam. base 1, +1 a cada 4 outros.
    grants: [
      { type: "damageStep", weaponGroup: "unarmed",
        value: { porOutroPoderDaCategoria: { category: "tormenta", per: 4, value: 1, base: 1 } } },
      { type: "ability", abilityId: "corpo-aberrante" },
    ],
  },
  {
    id: "cuspir-enxame",
    name: "Cuspir Enxame",
    description:
      "Você pode gastar uma ação completa e 2 PM para criar um enxame de insetos rubros (Médio, alcance curto, sustentada): 2d6 de dano de ácido no fim do seu turno a quem estiver no espaço. Para cada dois outros poderes da Tormenta, pode gastar +1 PM ao usar para +1d6 de dano.",
    category: "tormenta",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "cuspir-enxame" }],
  },
  {
    id: "dentes-afiados",
    name: "Dentes Afiados",
    description:
      "Você recebe uma arma natural de mordida (dano 1d4, crítico x2, corte). Uma vez por rodada, ao usar a ação agredir com outra arma, pode gastar 1 PM para um ataque corpo a corpo extra com a mordida.",
    category: "tormenta",
    prerequisites: [],
    // ponytail: o ataque extra por 1 PM continua sem grant type — fica na flag.
    grants: [
      { type: "naturalWeapon", name: "Mordida", damage: "1d4 cort", critMultiplier: 2 },
      { type: "ability", abilityId: "dentes-afiados" },
    ],
  },
  {
    id: "desprezar-a-realidade",
    name: "Desprezar a Realidade",
    description:
      "Você pode gastar 2 PM para ficar no limiar da realidade até o início do próximo turno: ignora terreno difícil e tem 20% de chance de ignorar cada ataque/efeito contra você. A chance aumenta 5% a cada dois outros poderes da Tormenta (máx. 50%).",
    category: "tormenta",
    prerequisites: [{ type: "categoryCount", category: "tormenta", min: 1 }],
    grants: [{ type: "ability", abilityId: "desprezar-a-realidade" }],
  },
  {
    id: "empunhadura-rubra",
    name: "Empunhadura Rubra",
    description:
      "Você pode gastar 1 PM para cobrir as mãos com carapaça rubra: até o fim da cena, +1 em Luta. O bônus aumenta em +1 para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    activation: "active",
    prerequisites: [],
    // O grant era uma auto-referência ({ability: "empunhadura-rubra"}), que não
    // produz efeito nenhum: o poder só se registrava como habilidade. O +1 em
    // Luta escalando "a cada dois outros poderes da Tormenta" é exatamente o
    // caso de porOutroPoderDaCategoria (ver types/grants.ts).
    grants: [
      {
        type: "skillBonus",
        skill: "Luta",
        value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } },
      },
    ],
  },
  {
    id: "fome-de-mana",
    name: "Fome de Mana",
    description:
      "Quando passa em um teste de resistência contra uma habilidade mágica, recebe 1 PM temporário cumulativo. Máximo por cena igual ao número de poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "fome-de-mana" }],
  },
  {
    id: "larva-explosiva",
    name: "Larva Explosiva",
    description:
      "Se uma criatura mordida por você nesta cena for reduzida a 0 ou menos PV, ela explode: 4d4 de dano de ácido a criaturas adjacentes (você é imune). O dano aumenta em +2d4 para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [{ type: "power", powerId: "dentes-afiados" }],
    grants: [{ type: "ability", abilityId: "larva-explosiva" }],
  },
  {
    id: "legiao-aberrante",
    name: "Legião Aberrante",
    description:
      "Seu corpo vira uma massa de insetos rubros: atravessa qualquer espaço por onde passaria uma moeda (terreno difícil) e recebe +1 em testes contra manobras e resistência contra efeitos com você como alvo (não área). O bônus aumenta em +1 a cada dois outros poderes da Tormenta.",
    category: "tormenta",
    prerequisites: [
      { type: "power", powerId: "anatomia-insana" },
      { type: "categoryCount", category: "tormenta", min: 3 },
    ],
    grants: [{ type: "ability", abilityId: "legiao-aberrante" }],
  },
  {
    id: "maos-membranosas",
    name: "Mãos Membranosas",
    description:
      "Você recebe +1 em Atletismo, Fortitude e testes de agarrar. O bônus aumenta em +1 para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [
      { type: "skillBonus", skill: "Atletismo", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
      { type: "skillBonus", skill: "Fortitude", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
      // ponytail: "testes de agarrar" não é uma perícia própria — sem grant de manobra; flag.
      { type: "ability", abilityId: "maos-membranosas" },
    ],
  },
  {
    id: "membros-estendidos",
    name: "Membros Estendidos",
    description:
      "Seus braços/armas naturais são grotescamente mais longos: +1,5m no alcance corpo a corpo. Aumenta mais +1,5m para cada quatro outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "membros-estendidos" }],
  },
  {
    id: "membros-extras",
    name: "Membros Extras",
    description:
      "Você possui duas armas naturais de patas insetoides (dano 1d4, crítico x2, corte). Uma vez por rodada, ao agredir com outra arma, pode gastar 2 PM para um ataque extra com cada pata. Com Ambidestria/Estilo de Duas Armas, pode empunhar armas leves nas patas (ainda 2 PM, –2 em todos os ataques).",
    category: "tormenta",
    prerequisites: [{ type: "categoryCount", category: "tormenta", min: 4 }],
    // Duas patas, mas uma entrada só: o ataque extra com cada uma custa PM e
    // não tem grant type — quem rola escolhe quantas vezes clicar.
    grants: [
      { type: "naturalWeapon", name: "Patas Insetoides", damage: "1d4 cort", critMultiplier: 2 },
      { type: "ability", abilityId: "membros-extras" },
    ],
  },
  {
    id: "mente-aberrante",
    name: "Mente Aberrante",
    description:
      "Você recebe resistência a efeitos mentais +1. Sempre que precisa de um teste de Vontade contra uma habilidade, quem a usou sofre 1d6 de dano psíquico. A cada dois outros poderes da Tormenta: +1 na resistência e +1d6 no dano.",
    category: "tormenta",
    prerequisites: [],
    // ponytail: "resistência a efeitos mentais" — sem grant type; flag.
    grants: [{ type: "ability", abilityId: "mente-aberrante" }],
  },
  {
    id: "olhos-vermelhos",
    name: "Olhos Vermelhos",
    description:
      "Você recebe visão no escuro e +1 em Intimidação. O bônus em Intimidação aumenta em +1 para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [
      { type: "sense", sense: "darkvision", range: 18 },
      { type: "skillBonus", skill: "Intimidação", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } } },
    ],
  },
  {
    id: "pele-corrompida",
    name: "Pele Corrompida",
    description:
      "Sua carne mesclou-se à matéria vermelha: redução de ácido, eletricidade, fogo, frio, luz e trevas 2. A RD aumenta em +2 para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [
      { type: "resistance", damageType: "acido", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 2, base: 2 } } },
      { type: "resistance", damageType: "trovao", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 2, base: 2 } } },
      { type: "resistance", damageType: "fogo", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 2, base: 2 } } },
      { type: "resistance", damageType: "frio", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 2, base: 2 } } },
      { type: "resistance", damageType: "luz", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 2, base: 2 } } },
      { type: "resistance", damageType: "trevas", value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 2, base: 2 } } },
    ],
  },
  {
    id: "sangue-acido",
    name: "Sangue Ácido",
    description:
      "Quando sofre dano por um ataque corpo a corpo, o atacante sofre 1 ponto de dano de ácido por poder da Tormenta que você possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "sangue-acido" }],
  },
  {
    id: "visco-rubro",
    name: "Visco Rubro",
    description:
      "Você pode gastar 1 PM para expelir líquido corrosivo: até o fim da cena, +1 nas rolagens de dano corpo a corpo. O bônus aumenta em +1 para cada dois outros poderes da Tormenta que possui.",
    category: "tormenta",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "visco-rubro" }],
  },

  // ─────────────────────────────────────────────────────────
  // Heróis de Arton, cap. 02 — Poderes da Tormenta
  // ─────────────────────────────────────────────────────────
  {
    id: "bolsoes-insanos",
    name: "Bolsões Insanos",
    description:
      "Seu corpo possui espaços vazios sob a pele ou carapaça: seu limite de carga aumenta em 2 espaços, mais 1 espaço para cada outro poder da Tormenta que você possui, e você recebe +5 em testes de Ladinagem para ocultar itens nesses espaços.",
    category: "tormenta",
    prerequisites: [],
    grants: [
      {
        type: "carryCapacity",
        value: { porOutroPoderDaCategoria: { category: "tormenta", per: 1, value: 1, base: 2 } },
      },
      {
        type: "conditional",
        when: "ocultando-itens",
        grants: [{ type: "skillBonus", skill: "Ladinagem", value: 5 }],
      },
    ],
  },
  {
    id: "carapaca-corrompida",
    name: "Carapaça Corrompida",
    description:
      "As placas quitinosas que recobrem seu corpo são especialmente grossas. Você recebe redução de dano 1. Essa RD aumenta em +1 para cada dois outros poderes da Tormenta que você possui.",
    category: "tormenta",
    prerequisites: [{ type: "power", powerId: "carapaca" }],
    grants: [
      {
        type: "resistance",
        damageType: "geral",
        value: { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } },
      },
    ],
  },
  {
    id: "repulsivo",
    name: "Repulsivo",
    description:
      "O primeiro ataque de cada inimigo contra você em cada cena sofre uma penalidade igual ao total de poderes da Tormenta que você possui (incluindo este). Após o primeiro ataque, os inimigos já se acostumaram com sua aparência e não sofrem mais essa penalidade.",
    category: "tormenta",
    // "Car –1 ou menor": pré-requisito INVERTIDO — daí o `max`. O `min` é
    // obrigatório no tipo, então vai num piso que nenhuma ficha alcança.
    prerequisites: [{ type: "attribute", attr: "cha", min: -99, max: -1 }],
    // ponytail: penalidade no ataque ALHEIO, e só no primeiro de cada inimigo
    // por cena — a ficha não modela modificadores aplicados a terceiros. Flag.
    grants: [{ type: "ability", abilityId: "repulsivo" }],
  },
  {
    id: "secrecao-cicatrizante",
    name: "Secreção Cicatrizante",
    description:
      "Você pode gastar uma ação padrão e 2 PM para secretar um fluido rubro sobre você mesmo ou uma criatura adjacente. O alvo recupera 2d6+2 PV mas fica enjoado por 1 rodada (Fort CD Con evita). Para cada dois outros poderes da Tormenta que possui, a cura aumenta em +1d6+1 e a CD em +1.",
    category: "tormenta",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "secrecao-cicatrizante" }],
  },
  {
    id: "simetria-radial",
    name: "Simetria Radial",
    description:
      "Seu físico se rearranjou e você não tem mais dois lados: não pode ser flanqueado nem ficar caído, e recebe um bônus de +5 para evitar ser agarrado.",
    category: "tormenta",
    prerequisites: [{ type: "categoryCount", category: "tormenta", min: 4 }],
    grants: [
      { type: "maneuverBonus", maneuver: "agarrar", value: 5 },
      // ponytail: imunidade a flanqueamento e a caído são ESTADOS de combate —
      // o motor não tem registro de imunidades a condições. Flag.
      { type: "ability", abilityId: "simetria-radial" },
    ],
  },
  {
    id: "tempo-mistico",
    name: "Tempo Místico",
    description:
      "Uma vez por rodada, quando você lança uma magia com execução de movimento, padrão ou completa, pode gastar 2 PM e perder 1d6, 1d8 ou 1d12 PV para diminuir o tempo de execução da magia em um, dois ou três passos (até um mínimo de ação livre). Essa perda de vida só pode ser curada com descanso.",
    category: "tormenta",
    prerequisites: [{ type: "categoryCount", category: "tormenta", min: 2 }],
    grants: [{ type: "ability", abilityId: "tempo-mistico" }],
  },
];
