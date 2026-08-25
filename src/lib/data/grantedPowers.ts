// ============================================================
// PODERES CONCEDIDOS — fonte de Grants da Devoção
// ============================================================
//
// Cada poder concedido emite Grant[], que entram na MESMA fila das
// demais fontes (raça/classe/origem/item). Poderes que concedem magias
// usam { type:'spell', divine:true } → conjuradas com Sabedoria.
//
// godId = divindade "dona" na tabela do livro; "shared" quando mais de um
// deus concede o mesmo poder (ver comentário acima de cada bloco). O gate
// real de "qual poder aparece pra qual deus" vem de Divindade.poderesConcedidos
// (src/lib/data/divindades/*.ts) — godId aqui é só organização/leitura.
//
// Mecânicas sem Grant type hoje (efeitos ativos custando PM, %chance,
// invocar criaturas, "aprende a lançar magia X" sem cross-ref ao catálogo
// de magias) ficam como flag `{ type:'ability', abilityId }` com grants
// adicionais quando há um bônus passivo isolável. description é o texto
// funcional do livro (não mais placeholder).

import type { Grant } from "../../types/grants";

export interface GrantedPower {
  id: string;
  nome: string;
  godId: string;          // divindade "dona" (ou "shared")
  description: string;
  grants: Grant[];
  // IDs de outros GrantedPower que não podem ser escolhidos junto deste (ex.:
  // Thyatis "Dom da Imortalidade" x "Dom da Ressurreição" — o livro descreve
  // a exclusão em prosa, mas nada validava isso até este campo existir).
  // Relação bidirecional: liste em AMBOS os poderes do par.
  excludes?: string[];
}

export const GRANTED_POWERS: GrantedPower[] = [
  // ─── Compartilhados ──────────────────────────────────────
  {
    // Arsenal, Khalmyr, Lin-Wu, Valkaria
    id: "coragem-total",
    nome: "Coragem Total",
    godId: "shared",
    description:
      "Você é imune a efeitos de medo, mágicos ou não. Este poder não elimina fobias raciais (como o medo de altura dos minotauros).",
    grants: [{ type: "ability", abilityId: "coragem-total" }],
  },
  {
    // Aharadak, Nimb
    id: "extase-da-loucura",
    nome: "Êxtase da Loucura",
    godId: "shared",
    description:
      "Toda vez que uma ou mais criaturas falham em um teste de Vontade contra uma de suas habilidades mágicas, você recebe 1 PM temporário cumulativo. Máximo de PM temporários por cena igual à sua Sabedoria.",
    // ponytail: PM temporário cumulativo por gatilho — sem grant type; flag.
    grants: [{ type: "ability", abilityId: "extase-da-loucura" }],
  },
  {
    // Arsenal, Valkaria
    id: "armas-da-ambicao",
    nome: "Armas da Ambição",
    godId: "shared",
    description:
      "Você recebe +1 em testes de ataque e na margem de ameaça com armas nas quais é proficiente.",
    // ponytail: "nas quais é proficiente" não é checado (sem gate de
    // proficiência por poder ainda) — vale pra toda arma, mesma lacuna aceita
    // em lin-wu-tradicao-de-linwu.
    grants: [
      { type: "attackBonus", source: { flat: 1 } },
      { type: "critModifier", rangeBonus: 1 },
      { type: "ability", abilityId: "armas-da-ambicao" },
    ],
  },
  {
    // Thwor, Valkaria
    id: "almejar-o-impossivel",
    nome: "Almejar o Impossível",
    godId: "shared",
    description:
      "Quando faz um teste de perícia, um resultado de 19 ou mais no dado sempre é um sucesso, não importando o valor a ser alcançado.",
    grants: [{ type: "ability", abilityId: "almejar-o-impossivel" }],
  },
  {
    // Megalokk, Thwor
    id: "olhar-amedrontador",
    nome: "Olhar Amedrontador",
    godId: "shared",
    description:
      "Você aprende e pode lançar Amedrontar. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "amedrontar", divine: true, bonusKnown: 1 }],
  },
  {
    // Kallyadranoch, Megalokk
    id: "presas-primordiais",
    nome: "Presas Primordiais",
    godId: "shared",
    description:
      "Você pode gastar 1 PM para transformar seus dentes em presas afiadas até o fim da cena: arma natural de mordida (dano 1d6, crítico x2, perfuração). Uma vez por rodada, ao agredir com outra arma, pode gastar 1 PM para um ataque extra com a mordida. Se já possuir outra mordida, o dano dela aumenta em dois passos.",
    grants: [{ type: "ability", abilityId: "presas-primordiais" }],
  },
  {
    // Lena, Thyatis
    id: "ataque-piedoso",
    nome: "Ataque Piedoso",
    godId: "shared",
    description:
      "Você pode usar armas de corpo a corpo para causar dano não letal sem sofrer a penalidade de –5 no teste de ataque.",
    grants: [{ type: "ability", abilityId: "ataque-piedoso" }],
  },

  // ─── Aharadak (Tormenta) ──────────────────────────────────────
  {
    id: "aharadak-afinidade-com-tormenta",
    nome: "Afinidade com a Tormenta",
    godId: "aharadak",
    description:
      "Você recebe +10 em testes de resistência contra efeitos da Tormenta, de suas criaturas e de devotos de Aharadak. Seu primeiro poder da Tormenta não conta para perda de Carisma.",
    // ponytail: bônus de resistência situacional (vs. Tormenta) + interação com
    // a perda de Carisma dos poderes da Tormenta — sem grant type; flag.
    grants: [{ type: "ability", abilityId: "aharadak-afinidade-com-tormenta" }],
  },
  {
    id: "aharadak-percepcao-temporal",
    nome: "Percepção Temporal",
    godId: "aharadak",
    description:
      "Você pode gastar 3 PM para somar sua Sabedoria (limitado pelo nível, não cumulativo com efeitos que somam este atributo) a seus ataques, Defesa e testes de Reflexos até o fim da cena.",
    grants: [{ type: "ability", abilityId: "aharadak-percepcao-temporal" }],
  },
  {
    id: "aharadak-rejeicao-divina",
    nome: "Rejeição Divina",
    godId: "aharadak",
    description: "Você recebe resistência a magia divina +5.",
    // ponytail: "resistência a magia" (não é damageType) — sem grant type; flag.
    grants: [{ type: "ability", abilityId: "aharadak-rejeicao-divina" }],
  },

  // ─── Allihanna (Natureza) ──────────────────────────────────────
  {
    id: "allihanna-compreender-os-ermos",
    nome: "Compreender os Ermos",
    godId: "allihanna",
    description:
      "Você recebe +2 em Sobrevivência e pode usar Sabedoria para Adestramento (em vez de Carisma).",
    grants: [
      { type: "skillBonus", skill: "Sobrevivência", value: 2 },
      { type: "attributeSwap", scope: { kind: "skill", skill: "Adestramento" }, from: "cha", to: "wis" },
    ],
  },
  {
    id: "allihanna-dedo-verde",
    nome: "Dedo Verde",
    godId: "allihanna",
    description:
      "Você aprende e pode lançar Controlar Plantas. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "controlar-plantas", divine: true, bonusKnown: 1 }],
  },
  {
    id: "allihanna-descanso-natural",
    nome: "Descanso Natural",
    godId: "allihanna",
    description: "Para você, dormir ao relento conta como condição de descanso confortável.",
    grants: [{ type: "ability", abilityId: "allihanna-descanso-natural" }],
  },
  {
    id: "allihanna-voz-da-natureza",
    nome: "Voz da Natureza",
    godId: "allihanna",
    description:
      "Você pode falar com animais (como Voz Divina) e aprende e pode lançar Acalmar Animal, mas só contra animais. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    // ponytail: "falar com animais" fica como flag (efeito à parte, não é a
    // magia Voz Divina); a restrição "só contra animais" não é imposta pelo
    // engine (o aprimoramento que expande o alvo pra monstro/espírito
    // continua disponível) — mesmo gap já aceito para os outros poderes
    // "aprende e pode lançar X, restrito a Y" desta lista.
    grants: [
      { type: "ability", abilityId: "allihanna-voz-da-natureza" },
      { type: "spell", spellId: "acalmar-animal", divine: true, bonusKnown: 1 },
    ],
  },

  // ─── Arsenal (Guerra) ──────────────────────────────────────
  {
    id: "arsenal-conjurar-arma",
    nome: "Conjurar Arma",
    godId: "arsenal",
    description:
      "Você pode gastar 1 PM para invocar uma arma corpo a corpo ou de arremesso com a qual seja proficiente. A arma surge em sua mão, fornece +1 em ataque e dano, é considerada mágica e dura pela cena. Não pode criar armas de disparo, mas pode criar 20 munições.",
    grants: [{ type: "ability", abilityId: "arsenal-conjurar-arma" }],
  },
  {
    id: "arsenal-fe-guerreira",
    nome: "Fé Guerreira",
    godId: "arsenal",
    description:
      "Você pode usar Sabedoria para Guerra (em vez de Inteligência). Em combate, pode gastar 2 PM para substituir um teste de perícia (exceto ataque) por um teste de Guerra.",
    grants: [
      { type: "attributeSwap", scope: { kind: "skill", skill: "Guerra" }, from: "int", to: "wis" },
      // ponytail: substituir um teste de perícia por Guerra (2 PM, em combate) — sem grant type; flag.
      { type: "ability", abilityId: "arsenal-fe-guerreira" },
    ],
  },
  {
    id: "arsenal-sangue-de-ferro",
    nome: "Sangue de Ferro",
    godId: "arsenal",
    description:
      "Você pode pagar 3 PM para receber +2 em rolagens de dano e redução de dano 5 até o fim da cena.",
    grants: [{ type: "ability", abilityId: "arsenal-sangue-de-ferro" }],
  },

  // ─── Azgher (Sol) ──────────────────────────────────────
  {
    id: "azgher-espada-solar",
    nome: "Espada Solar",
    godId: "azgher",
    description:
      "Você pode gastar 1 PM para fazer uma arma corpo a corpo de corte empunhada causar +1d6 de dano de fogo até o fim da cena.",
    grants: [{ type: "ability", abilityId: "azgher-espada-solar" }],
  },
  {
    id: "azgher-fulgor-solar",
    nome: "Fulgor Solar",
    godId: "azgher",
    description:
      "Você recebe redução de frio e trevas 5. Quando é alvo de um ataque, pode gastar 1 PM para emitir um clarão solar que deixa o atacante ofuscado por uma rodada.",
    grants: [
      { type: "resistance", damageType: "frio", value: 5 },
      { type: "resistance", damageType: "trevas", value: 5 },
      { type: "ability", abilityId: "azgher-fulgor-solar" },
    ],
  },
  {
    id: "azgher-habitante-do-deserto",
    nome: "Habitante do Deserto",
    godId: "azgher",
    description:
      "Você recebe redução de fogo 10 e pode pagar 1 PM para criar água pura e potável suficiente para um odre.",
    grants: [
      { type: "resistance", damageType: "fogo", value: 10 },
      { type: "ability", abilityId: "azgher-habitante-do-deserto" },
    ],
  },
  {
    id: "azgher-inimigo-de-tenebra",
    nome: "Inimigo de Tenebra",
    godId: "azgher",
    description:
      "Seus ataques e habilidades causam +1d6 pontos de dano contra mortos-vivos. Quando usa um efeito que gera luz, o alcance da iluminação dobra.",
    grants: [{ type: "ability", abilityId: "azgher-inimigo-de-tenebra" }],
  },

  // ─── Hyninn (Trapaça) ──────────────────────────────────────
  {
    id: "hyninn-apostar-com-o-trapaceiro",
    nome: "Apostar com o Trapaceiro",
    godId: "hyninn",
    description:
      "Quando faz um teste de perícia, pode gastar 1 PM para apostar com Hyninn: você e o mestre rolam 1d20 (o dele em segredo) e você escolhe qual resultado usar.",
    grants: [{ type: "ability", abilityId: "hyninn-apostar-com-o-trapaceiro" }],
  },
  {
    id: "hyninn-farsa-do-fingidor",
    nome: "Farsa do Fingidor",
    godId: "hyninn",
    description:
      "Você aprende e pode lançar Criar Ilusão. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "criar-ilusao", divine: true, bonusKnown: 1 }],
  },
  {
    id: "hyninn-forma-de-macaco",
    nome: "Forma de Macaco",
    godId: "hyninn",
    description:
      "Você pode gastar uma ação completa e 2 PM para virar um macaco (tamanho Minúsculo: +5 Furtividade/–5 manobra, deslocamento de escalar 9m). Equipamento some até você voltar ao normal. Dura indefinidamente até atacar, lançar magia ou sofrer dano.",
    grants: [{ type: "ability", abilityId: "hyninn-forma-de-macaco" }],
  },
  {
    id: "hyninn-golpista-divino",
    nome: "Golpista Divino",
    godId: "hyninn",
    description: "Você recebe +2 em Enganação, Jogatina e Ladinagem.",
    grants: [
      { type: "skillBonus", skill: "Enganação", value: 2 },
      { type: "skillBonus", skill: "Jogatina", value: 2 },
      { type: "skillBonus", skill: "Ladinagem", value: 2 },
    ],
  },

  // ─── Kallyadranoch (Dragões) ──────────────────────────────────────
  {
    id: "kallyadranoch-aura-de-medo",
    nome: "Aura de Medo",
    godId: "kallyadranoch",
    description:
      "Você pode gastar 2 PM para gerar uma aura de medo (alcance curto, até o fim da cena). Inimigos que entrem fazem Vontade (CD Car) ou ficam abalados até o fim da cena; sucesso dá imunidade por um dia.",
    grants: [{ type: "ability", abilityId: "kallyadranoch-aura-de-medo" }],
  },
  {
    id: "kallyadranoch-escamas-dracronicas",
    nome: "Escamas Dracônicas",
    godId: "kallyadranoch",
    description: "Você recebe +2 na Defesa e em Fortitude.",
    grants: [
      { type: "defense", value: 2 },
      { type: "skillBonus", skill: "Fortitude", value: 2 },
    ],
  },
  {
    id: "kallyadranoch-servos-do-dragao",
    nome: "Servos do Dragão",
    godId: "kallyadranoch",
    description:
      "Você pode gastar uma ação completa e 2 PM para invocar 2d4+1 kobolds em alcance curto (For –1, Des 2, 1 PV, sem Defesa/testes de resistência). Desaparecem ao morrer ou no fim da cena.",
    grants: [{ type: "ability", abilityId: "kallyadranoch-servos-do-dragao" }],
  },

  // ─── Khalmyr (Justiça) ──────────────────────────────────────
  {
    id: "khalmyr-dom-da-verdade",
    nome: "Dom da Verdade",
    godId: "khalmyr",
    description:
      "Você pode pagar 2 PM para receber +5 em testes de Intuição, e em Percepção contra Enganação e Furtividade, até o fim da cena.",
    grants: [{ type: "ability", abilityId: "khalmyr-dom-da-verdade" }],
  },
  {
    id: "khalmyr-espada-justiceira",
    nome: "Espada Justiceira",
    godId: "khalmyr",
    description:
      "Você pode gastar 1 PM para encantar sua espada (ou outra arma corpo a corpo de corte empunhada): dano aumentado em um passo até o fim da cena.",
    grants: [{ type: "ability", abilityId: "khalmyr-espada-justiceira" }],
  },
  {
    id: "khalmyr-reparar-injustica",
    nome: "Reparar Injustiça",
    godId: "khalmyr",
    description:
      "Uma vez por rodada, quando um oponente em alcance curto acerta você ou um aliado, pode gastar 2 PM para fazê-lo repetir o ataque, usando o pior resultado.",
    grants: [{ type: "ability", abilityId: "khalmyr-reparar-injustica" }],
  },

  // ─── Lena (Vida) ──────────────────────────────────────
  {
    id: "lena-aura-restauradora",
    nome: "Aura Restauradora",
    godId: "lena",
    description:
      "Efeitos de cura usados por você e aliados em alcance curto recuperam +1 PV por dado.",
    grants: [{ type: "ability", abilityId: "lena-aura-restauradora" }],
  },
  {
    id: "lena-cura-gentil",
    nome: "Cura Gentil",
    godId: "lena",
    description: "Você soma seu Carisma aos PV restaurados por suas habilidades mágicas de cura.",
    grants: [{ type: "ability", abilityId: "lena-cura-gentil" }],
  },
  {
    id: "lena-curandeira-perfeita",
    nome: "Curandeira Perfeita",
    godId: "lena",
    description:
      "Você sempre pode escolher 10 em testes de Cura e não sofre penalidade por usá-la sem maleta de medicamentos (+2, ou +5 se ela for aprimorada).",
    grants: [{ type: "ability", abilityId: "lena-curandeira-perfeita" }],
  },

  // ─── Lin-Wu (Samurai) ──────────────────────────────────────
  {
    id: "linwu-kiai-divino",
    nome: "Kiai Divino",
    godId: "lin-wu",
    description:
      "Uma vez por rodada, ao fazer um ataque corpo a corpo, pode pagar 3 PM: se acertar, causa dano máximo sem rolar dados.",
    grants: [{ type: "ability", abilityId: "linwu-kiai-divino" }],
  },
  {
    id: "linwu-mente-vazia",
    nome: "Mente Vazia",
    godId: "lin-wu",
    description: "Você recebe +2 em Iniciativa, Percepção e Vontade.",
    grants: [
      { type: "skillBonus", skill: "Iniciativa", value: 2 },
      { type: "skillBonus", skill: "Percepção", value: 2 },
      { type: "skillBonus", skill: "Vontade", value: 2 },
    ],
  },
  {
    id: "linwu-tradicao-de-linwu",
    nome: "Tradição de Lin-Wu",
    godId: "lin-wu",
    description:
      "Você considera a katana uma arma simples e, se proficiente em armas marciais, recebe +1 na margem de ameaça com ela.",
    // +1 margem de ameaça é condicionado a "proficiente em armas marciais" —
    // não gated (mesma lacuna de outras condições intrínsecas ainda não
    // registradas em lib/engine/conditions.ts).
    grants: [
      { type: "weaponCategory", weapons: ["katana"], treatAs: "simples" },
      { type: "critModifier", rangeBonus: 1, weaponGroup: "katana" },
    ],
  },

  // ─── Marah (Paz) ──────────────────────────────────────
  {
    id: "marah-aura-de-paz",
    nome: "Aura de Paz",
    godId: "marah",
    description:
      "Você pode gastar 2 PM para gerar uma aura de paz (alcance curto, uma cena). Inimigos que tentem ação hostil contra você fazem Vontade (CD Car) ou perdem a ação; sucesso dá imunidade por um dia.",
    grants: [{ type: "ability", abilityId: "marah-aura-de-paz" }],
  },
  {
    id: "marah-dom-da-esperanca",
    nome: "Dom da Esperança",
    godId: "marah",
    description:
      "Você soma sua Sabedoria em seus PV em vez de Constituição, e se torna imune às condições alquebrado, esmorecido e frustrado.",
    grants: [
      { type: "attributeSwap", scope: { kind: "pv" }, from: "con", to: "wis" },
      // ponytail: imunidade a alquebrado/esmorecido/frustrado — sem grant de condição; flag.
      { type: "ability", abilityId: "marah-dom-da-esperanca" },
    ],
  },
  {
    id: "marah-palavras-de-bondade",
    nome: "Palavras de Bondade",
    godId: "marah",
    description:
      "Você aprende e pode lançar Enfeitiçar. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "enfeiticar", divine: true, bonusKnown: 1 }],
  },
  {
    id: "marah-talento-artistico",
    nome: "Talento Artístico",
    godId: "marah",
    description: "Você recebe +2 em Acrobacia, Atuação e Diplomacia.",
    grants: [
      { type: "skillBonus", skill: "Acrobacia", value: 2 },
      { type: "skillBonus", skill: "Atuação", value: 2 },
      { type: "skillBonus", skill: "Diplomacia", value: 2 },
    ],
  },

  // ─── Megalokk (Monstros) ──────────────────────────────────────
  {
    id: "megalokk-urro-divino",
    nome: "Urro Divino",
    godId: "megalokk",
    description:
      "Quando faz um ataque ou lança uma magia, pode pagar 1 PM para somar sua Constituição (mínimo +1) à rolagem de dano.",
    grants: [{ type: "damageBonus", source: { attr: "con" } }],
  },
  {
    id: "megalokk-voz-dos-monstros",
    nome: "Voz dos Monstros",
    godId: "megalokk",
    description:
      "Você conhece os idiomas de todos os monstros inteligentes e pode se comunicar com monstros não inteligentes (Int –4 ou menor), como Voz Divina.",
    // ponytail: "como Voz Divina" é comparação de sabor (explica o efeito),
    // não concede a magia Voz Divina em si — fica como flag.
    grants: [{ type: "ability", abilityId: "megalokk-voz-dos-monstros" }],
  },

  // ─── Nimb (Caos) ──────────────────────────────────────
  {
    id: "nimb-poder-oculto",
    nome: "Poder Oculto",
    godId: "nimb",
    description:
      "Você pode gastar uma ação de movimento e 2 PM para receber +2 em Força, Destreza ou Constituição (1d6: 1-2/3-4/5-6) até o fim da cena. Pode usar várias vezes; bônus no mesmo atributo não acumula.",
    grants: [{ type: "ability", abilityId: "nimb-poder-oculto" }],
  },
  {
    id: "nimb-sorte-dos-loucos",
    nome: "Sorte dos Loucos",
    godId: "nimb",
    description:
      "Você pode pagar 1 PM para rolar novamente um teste recém realizado. Se ainda assim falhar, perde 1d6 PM.",
    grants: [{ type: "ability", abilityId: "nimb-sorte-dos-loucos" }],
  },
  {
    id: "nimb-transmissao-da-loucura",
    nome: "Transmissão da Loucura",
    godId: "nimb",
    description:
      "Você pode lançar Sussurros Insanos (CD Car). Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "sussurros-insanos", divine: true, bonusKnown: 1, castingAttr: "cha" }],
  },

  // ─── Oceano (Mares) ──────────────────────────────────────
  {
    id: "oceano-anfibio",
    nome: "Anfíbio",
    godId: "oceano",
    description:
      "Você pode respirar embaixo d'água e adquire deslocamento de natação igual a seu deslocamento terrestre.",
    grants: [{ type: "ability", abilityId: "oceano-anfibio" }],
  },
  {
    id: "oceano-arsenal-das-profundezas",
    nome: "Arsenal das Profundezas",
    godId: "oceano",
    description:
      "Você recebe +2 nas rolagens de dano com azagaias, lanças e tridentes e seu multiplicador de crítico com essas armas aumenta em +1.",
    grants: [
      { type: "damageBonus", source: { flat: 2 }, weaponGroup: "azagaias-lancas-tridentes" },
      { type: "critModifier", multiplierBonus: 1, weaponGroup: "azagaias-lancas-tridentes" },
    ],
  },
  {
    id: "oceano-mestre-dos-mares",
    nome: "Mestre dos Mares",
    godId: "oceano",
    description:
      "Você pode falar com animais aquáticos (como Voz Divina) e aprende e pode lançar Acalmar Animal, mas só contra criaturas aquáticas. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    // ponytail: mesma decisão de allihanna-voz-da-natureza — "só contra
    // criaturas aquáticas" não é imposto pelo engine (subconjunto do alvo
    // normal "1 animal" da magia).
    grants: [
      { type: "ability", abilityId: "oceano-mestre-dos-mares" },
      { type: "spell", spellId: "acalmar-animal", divine: true, bonusKnown: 1 },
    ],
  },
  {
    id: "oceano-sopro-do-mar",
    nome: "Sopro do Mar",
    godId: "oceano",
    description:
      "Você pode gastar uma ação padrão e 1 PM para soprar vento marinho em cone de 6m: 2d6 de dano de frio (Reflexos CD Sab reduz à metade). Pode aprender Sopro das Uivantes como magia divina (custo –1 PM).",
    // ponytail: fica como flag — "pode aprender" é escolha opcional do
    // jogador (≠ bonusKnown automático) e o desconto de –1 PM não tem
    // resolvedor (pmCostReduction hoje só é coletado, nunca aplicado — ver
    // TODO em powers/magic.ts:foco-em-magia). Converter só a parte "pode
    // aprender" pra spellAccess não adicionaria comportamento real.
    grants: [{ type: "ability", abilityId: "oceano-sopro-do-mar" }],
  },

  // ─── Sszzaas (Traição) ──────────────────────────────────────
  {
    id: "sszzaas-astucia-da-serpente",
    nome: "Astúcia da Serpente",
    godId: "sszzaas",
    description: "Você recebe +2 em Enganação, Furtividade e Intuição.",
    grants: [
      { type: "skillBonus", skill: "Enganação", value: 2 },
      { type: "skillBonus", skill: "Furtividade", value: 2 },
      { type: "skillBonus", skill: "Intuição", value: 2 },
    ],
  },
  {
    id: "sszzaas-familiar-ofidico",
    nome: "Familiar Ofídico",
    godId: "sszzaas",
    description: "Você recebe um familiar cobra que não conta em seu limite de parceiros.",
    grants: [{ type: "ability", abilityId: "sszzaas-familiar-ofidico" }],
  },
  {
    id: "sszzaas-presas-venenosas",
    nome: "Presas Venenosas",
    godId: "sszzaas",
    description:
      "Você pode gastar uma ação de movimento e 1 PM para envenenar uma arma corpo a corpo empunhada: em caso de acerto, causa perda de 1d12 PV. Dura até atingir uma criatura ou até o fim da cena.",
    grants: [{ type: "ability", abilityId: "sszzaas-presas-venenosas" }],
  },
  {
    id: "sszzaas-sangue-ofidico",
    nome: "Sangue Ofídico",
    godId: "sszzaas",
    description: "Você recebe resistência a veneno +5 e a CD para resistir aos seus venenos aumenta em +2.",
    // ponytail: "CD dos seus venenos +2" sem grant type (CD de veneno não é
    // rastreada); fica só na flag. A resistência a veneno é numérica direta.
    grants: [
      { type: "resistance", damageType: "veneno", value: 5 },
      { type: "ability", abilityId: "sszzaas-sangue-ofidico" },
    ],
  },

  // ─── Tanna-Toh (Conhecimento) ──────────────────────────────────────
  {
    id: "tannatoh-conhecimento-enciclopedico",
    nome: "Conhecimento Enciclopédico",
    godId: "tanna-toh",
    description: "Você se torna treinado em duas perícias baseadas em Inteligência a sua escolha.",
    grants: [
      {
        type: "choice",
        choiceId: "tannatoh-conhecimento-enciclopedico:pericias",
        pick: 2,
        options: [],
        query: { entity: "skill" },
      },
    ],
  },
  {
    id: "tannatoh-mente-analitica",
    nome: "Mente Analítica",
    godId: "tanna-toh",
    description: "Você recebe +2 em Intuição, Investigação e Vontade.",
    grants: [
      { type: "skillBonus", skill: "Intuição", value: 2 },
      { type: "skillBonus", skill: "Investigação", value: 2 },
      { type: "skillBonus", skill: "Vontade", value: 2 },
    ],
  },
  {
    id: "tannatoh-pesquisa-abencoada",
    nome: "Pesquisa Abençoada",
    godId: "tanna-toh",
    description:
      "Passando uma hora pesquisando, você pode rolar novamente um teste de perícia INT/SAB feito desde a última cena. Bônus de +2 (biblioteca pequena) ou +5 (templo/universidade) se tiver acesso a mais livros.",
    grants: [{ type: "ability", abilityId: "tannatoh-pesquisa-abencoada" }],
  },
  {
    id: "tannatoh-voz-da-civilizacao",
    nome: "Voz da Civilização",
    godId: "tanna-toh",
    description: "Você está sempre sob efeito de Compreensão.",
    // "Sempre sob efeito" (permanente) ≠ "aprende e pode lançar" (as demais
    // deste padrão) — modelado como a magia concedida, mais próxima disponível.
    grants: [{ type: "spell", spellId: "compreensao", divine: true, bonusKnown: 1 }],
  },

  // ─── Tenebra (Trevas) ──────────────────────────────────────
  {
    id: "tenebra-caricia-sombria",
    nome: "Carícia Sombria",
    godId: "tenebra",
    description:
      "Você pode gastar 1 PM e ação padrão para tocar uma criatura em alcance corpo a corpo: 2d6 de dano de trevas (Fortitude CD Sab reduz à metade); você recupera PV igual à metade do dano causado. Pode aprender Toque Vampírico como magia divina (custo –1 PM).",
    // ponytail: mesmo motivo de oceano-sopro-do-mar — "pode aprender" é
    // opcional e o desconto de PM não é aplicado por nenhum resolvedor.
    grants: [{ type: "ability", abilityId: "tenebra-caricia-sombria" }],
  },
  {
    id: "tenebra-manto-da-penumbra",
    nome: "Manto da Penumbra",
    godId: "tenebra",
    description:
      "Você aprende e pode lançar Escuridão. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "escuridao", divine: true, bonusKnown: 1 }],
  },
  {
    id: "tenebra-visao-nas-trevas",
    nome: "Visão nas Trevas",
    godId: "tenebra",
    description: "Você enxerga perfeitamente no escuro, incluindo em magias de escuridão.",
    grants: [{ type: "sense", sense: "darkvision", range: 18 }],
  },
  {
    id: "tenebra-zumbificar",
    nome: "Zumbificar",
    godId: "tenebra",
    description:
      "Você pode gastar uma ação completa e 3 PM para reanimar o cadáver de uma criatura Pequena ou Média adjacente por um dia (aliado iniciante à sua escolha entre combatente/fortão/guardião). Ao sofrer dano, pode sacrificá-lo para sofrer só metade.",
    grants: [{ type: "ability", abilityId: "tenebra-zumbificar" }],
  },

  // ─── Thwor (Goblinoides) ──────────────────────────────────────
  {
    id: "thwor-furia-divina",
    nome: "Fúria Divina",
    godId: "thwor",
    description:
      "Você pode gastar 2 PM para invocar fúria selvagem: até o fim da cena, +2 em ataques e dano corpo a corpo, mas não pode usar Furtividade nem lançar magias. Combinado com Fúria (Bárbaro), a fúria também dura a cena inteira.",
    grants: [{ type: "ability", abilityId: "thwor-furia-divina" }],
  },
  {
    id: "thwor-tropas-duyshidakk",
    nome: "Tropas Duyshidakk",
    godId: "thwor",
    description:
      "Você pode gastar uma ação completa e 2 PM para invocar 1d4+1 goblinoides em alcance curto (For 1, Des 2, 1 PV, sem Defesa/testes de resistência). Desaparecem ao morrer ou no fim da cena.",
    grants: [{ type: "ability", abilityId: "thwor-tropas-duyshidakk" }],
  },

  // ─── Thyatis (Ressurreição) ──────────────────────────────────────
  {
    id: "thyatis-dom-da-imortalidade",
    nome: "Dom da Imortalidade",
    godId: "thyatis",
    description:
      "Você é imortal: sempre que morre, não importa o motivo, volta à vida após 3d6 dias. Apenas paladinos podem escolher este poder. Um personagem pode ter Dom da Imortalidade ou Dom da Ressurreição, mas não ambos.",
    grants: [{ type: "ability", abilityId: "thyatis-dom-da-imortalidade" }],
    excludes: ["thyatis-dom-da-ressurreicao"],
  },
  {
    id: "thyatis-dom-da-profecia",
    nome: "Dom da Profecia",
    godId: "thyatis",
    description:
      "Você pode lançar Augúrio. Caso aprenda novamente essa magia, seu custo diminui em –1 PM. Também pode gastar 2 PM para +2 em um teste.",
    // ponytail: "+2 em um teste por 2 PM" fica como flag (ativação sem home
    // no Grant hoje — mesmo gap dos poderes ativos, ver poderes-gaps-engine.md).
    grants: [
      { type: "ability", abilityId: "thyatis-dom-da-profecia" },
      { type: "spell", spellId: "augurio", divine: true, bonusKnown: 1 },
    ],
  },
  {
    id: "thyatis-dom-da-ressurreicao",
    nome: "Dom da Ressurreição",
    godId: "thyatis",
    description:
      "Você pode gastar uma ação completa e todos os PM (mínimo 1) para tocar o corpo de uma criatura morta há menos de um ano e ressuscitá-la (1 PV, 0 PM, perde 1 de Constituição permanente). Só pode ser usado uma vez em cada criatura. Apenas clérigos. Não pode ter também Dom da Imortalidade.",
    grants: [{ type: "ability", abilityId: "thyatis-dom-da-ressurreicao" }],
    excludes: ["thyatis-dom-da-imortalidade"],
  },

  // ─── Valkaria (Ambição) ──────────────────────────────────────
  {
    id: "valkaria-liberdade-divina",
    nome: "Liberdade Divina",
    godId: "valkaria",
    description:
      "Você pode gastar 2 PM e uma reação para lançar Libertação com alcance pessoal e duração de 1 rodada.",
    // ponytail: fica como flag — não é "aprender e lançar a magia normal"
    // (Libertação de verdade é 4º círculo/10 PM, ação padrão); aqui é uma
    // versão própria (2 PM fixo, reação, alcance/duração trocados). Um
    // grant `spell` normal misrepresentaria o custo e a execução reais.
    grants: [{ type: "ability", abilityId: "valkaria-liberdade-divina" }],
  },

  // ─── Wynna (Magia) ──────────────────────────────────────
  {
    id: "wynna-bencao-do-mana",
    nome: "Bênção do Mana",
    godId: "wynna",
    description: "Você recebe +1 PM a cada nível ímpar.",
    // ponytail: "por nível ímpar" — Scaled não tem divisor/paridade; flag.
    grants: [{ type: "ability", abilityId: "wynna-bencao-do-mana" }],
  },
  {
    id: "wynna-centelha-magica",
    nome: "Centelha Mágica",
    godId: "wynna",
    description:
      "Escolha uma magia arcana ou divina de 1º círculo. Você aprende e pode lançar essa magia. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [
      {
        type: "choice",
        choiceId: "wynna-centelha-magica:magia",
        pick: 1,
        options: [],
        query: { entity: "spell", circle: 1 },
      },
    ],
  },
  {
    id: "wynna-escudo-magico",
    nome: "Escudo Mágico",
    godId: "wynna",
    description:
      "Quando lança uma magia, você recebe um bônus na Defesa igual ao círculo da magia lançada até o início do seu próximo turno.",
    grants: [{ type: "ability", abilityId: "wynna-escudo-magico" }],
  },
  {
    id: "wynna-teurgista-mistico",
    nome: "Teurgista Místico",
    godId: "wynna",
    description:
      "Até uma magia de cada círculo que você aprender poderá ser escolhida entre magias divinas (se arcano) ou arcanas (se divino). Pré-requisito: habilidade de classe Magias.",
    grants: [{ type: "ability", abilityId: "wynna-teurgista-mistico" }],
  },
];

export const GRANTED_POWER_BY_ID: Record<string, GrantedPower> = Object.fromEntries(
  GRANTED_POWERS.map((p) => [p.id, p])
);

// Resolve IDs em poderes, ignorando órfãos (homebrew removido).
export function getGrantedPowers(ids: string[]): GrantedPower[] {
  return ids
    .map((id) => GRANTED_POWER_BY_ID[id])
    .filter((p): p is GrantedPower => p !== undefined);
}
