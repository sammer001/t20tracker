// ============================================================
// PODERES DE GRUPO — Heróis de Arton, cap. 02
// ============================================================
// "Poderes de grupo fornecem bônus maiores que outros poderes; contudo, só
// funcionam se houver outro personagem com o mesmo poder na cena."
//
// Daí a categoria própria (`group`), ao lado de combate/destino/magia/
// tormenta/raça em GENERAL_POWER_CATEGORIES, com badge separada no picker.
//
// O TETO DESTA CATEGORIA INTEIRA é estrutural, não uma lacuna de vocabulário:
// a ficha conhece UM personagem. Quantos aliados têm o mesmo poder, qual o
// maior valor de perícia do grupo, quantos PV somados a mesa tem — nada disso
// está ao alcance de uma ficha individual. Por isso quase todo poder daqui é
// flag `ability` + uma linha SITUACIONAL `aliado-com-o-mesmo-poder`, que é
// justamente o que o jogador precisa ver: "isto só vale se outro jogador
// também tiver".
//
// A exceção é Parede de Escudos: +5 na Defesa e RD 5 são números FIXOS, e as
// duas condições que a ficha realmente conhece (estar de escudo, ter gasto a
// ação) viram `activation: "active"` + conditional `empunhando-escudo`.

import type { Power } from "../../../types/powers";
import type { Grant } from "../../../types/grants";

// Atalho: todo poder daqui é `category: "group"` e ganha a mesma linha
// situacional, para o jogador nunca esquecer a trava da categoria.
function groupPower(
  id: string,
  name: string,
  description: string,
  extra: Partial<Power> = {},
  grants: Grant[] = []
): Power {
  return {
    id,
    name,
    category: "group",
    description,
    prerequisites: extra.prerequisites ?? [],
    grants: [
      ...grants,
      { type: "conditional", when: "aliado-com-o-mesmo-poder", grants: [{ type: "ability", abilityId: id }] },
    ],
    ...(extra.activation ? { activation: extra.activation } : {}),
  };
}

export const GROUP_POWERS: Power[] = [
  groupPower(
    "grupo-abrir-a-guarda", "Abrir a Guarda",
    "Quando você agarra ou derruba um inimigo, aliados com este poder em alcance curto desse inimigo podem gastar 2 PM para fazer um ataque contra ele. Cada personagem só pode fazer um ataque dessa forma por rodada.",
    { prerequisites: [{ type: "skillAnyOf", skillIds: ["Luta", "Pontaria"] }] }
  ),
  groupPower(
    "grupo-ajuda-do-amador", "Ajuda do Amador",
    "Você pode gastar uma ação padrão e fazer um teste para ajudar, mas para atrapalhar um inimigo em alcance curto, usando qualquer perícia que possa justificar. Se fizer isso, seus aliados com este poder aplicam o bônus da ajuda em seus testes de ataque contra esse inimigo por 1 rodada."
  ),
  groupPower(
    "grupo-apontar-fraqueza", "Apontar Fraqueza",
    "Quando você faz um acerto crítico, cada aliado com este poder pode gastar 2 PM em seu primeiro ataque contra o mesmo alvo nessa rodada: se acertar, o ataque é um crítico. Cada personagem só pode fazer um acerto crítico dessa forma por cena."
  ),
  groupPower(
    "grupo-barragem-de-golpes", "Barragem de Golpes",
    "Quando você causa dano em um inimigo, seus aliados com este poder recebem um bônus de +1 em rolagens de dano contra o mesmo alvo pela cena (limitado, para cada personagem, pelo nível dele). O bônus acaba se nenhum personagem com este poder causar dano ao inimigo em uma rodada."
  ),
  groupPower(
    "grupo-bode-expiatorio", "Bode Expiatório",
    "Sempre que a categoria de atitude de um NPC piorar em relação a um personagem com este poder, você pode automaticamente assumir a culpa pelo que causou isso: a atitude do NPC piora para você e permanece a mesma para seu aliado."
  ),
  groupPower(
    "grupo-bote-coletivo", "Bote Coletivo",
    "Você recebe um bônus igual ao número de aliados com este poder em testes de Iniciativa e, na primeira rodada de cada combate, em testes de perícia e na CD de suas habilidades.",
    { prerequisites: [{ type: "skill", skillId: "Iniciativa" }] }
    // ponytail: o bônus é o NÚMERO DE ALIADOS com o poder — a ficha não sabe
    // quantos são. Nem `Scaled` nem uma condição resolvem: falta o dado.
  ),
  groupPower(
    "grupo-conforto-familiar", "Conforto Familiar",
    "Sempre que você dorme perto de aliados com este poder, para cada um desses aliados você começa o dia seguinte com 3 PV e 1 PM temporários por patamar, independente das condições de descanso."
  ),
  groupPower(
    "grupo-conselhos-salvadores", "Conselhos Salvadores",
    "Você pode gastar 2 PM para fazer um teste de resistência usando o valor de perícia de um aliado em alcance curto que tenha este poder."
  ),
  groupPower(
    "grupo-corrente-de-corpos", "Corrente de Corpos",
    "Uma vez por rodada, você pode entregar um item que esteja empunhando a qualquer aliado com este poder como uma ação livre, desde que estejam em alcance curto um do outro ou haja outros aliados com este poder entre os dois."
  ),
  groupPower(
    "grupo-defesa-do-martir", "Defesa do Mártir",
    "Uma vez por rodada, quando um aliado em alcance curto que também tenha este poder sofrer dano, você pode gastar 2 PM para sofrer esse dano no lugar dele."
  ),
  groupPower(
    "grupo-dinheiro-atrai-dinheiro", "Dinheiro Atrai Dinheiro",
    "Cada personagem com este poder adiciona 5% ao resultado das tabelas em todas as rolagens de tesouro do grupo. Vale só para tesouro rolado e encontrado por todo o grupo."
  ),
  groupPower(
    "grupo-escudo-vivo", "Escudo Vivo",
    "Quando mais de um personagem com este poder for afetado por dano em área, você pode gastar 2 PM para sofrer o dano no lugar desses aliados em alcance curto. Cada um faz seu teste de resistência normalmente e você sofre todo o dano que eles sofreriam; suas imunidades e RD se aplicam."
  ),
  groupPower(
    "grupo-espirito-de-uniao", "Espírito de União",
    "Só funciona se TODOS os membros do grupo o tiverem escolhido. No início da rodada, cada personagem com este poder pode gastar 2 PM: até o fim da cena, esses personagens compartilham um total de PV igual à soma dos PV de cada um. Se o total acabar, todos sofrem os efeitos de serem reduzidos a 0 PV. No fim da cena, divida os PV restantes igualmente.",
    {
      prerequisites: [
        { type: "power", powerId: "grupo-exercito-de-um-grupo-so" },
        // "outro poder de grupo": 1 outro já adquirido na categoria — e
        // Exército de Um Grupo Só, exigido acima, não conta para este mínimo
        // por si só, então o requisito real são 2 poderes de grupo.
        { type: "categoryCount", category: "group", min: 2 },
      ],
    }
  ),
  groupPower(
    "grupo-exercito-de-um-grupo-so", "Exército de Um Grupo Só",
    "Você pode gastar uma ação padrão e 2 PM para formar um bando com seus aliados com este poder, desde que cada um gaste uma ação padrão e 2 PM na mesma rodada. Enquanto formam o bando, os aliados não podem executar ações (exceto reações), mas cada um fornece +2 em seus testes de ataque; você causa metade do dano mesmo errando e, acertando por 10 ou mais, os aliados somam o dano de um ataque ao seu.",
    { prerequisites: [{ type: "skill", skillId: "Guerra" }] }
  ),
  groupPower(
    "grupo-magia-comunitaria", "Magia Comunitária",
    "Uma vez por rodada, quando você lança uma magia com alvo você ou 1 criatura, para cada aliado em alcance curto com este poder você pode pagar o custo da magia novamente para que ele também se beneficie do efeito."
  ),
  groupPower(
    "grupo-mao-amiga", "Mão Amiga",
    "Sempre que você fizer uma ação que demora mais de uma semana, seus aliados com este poder podem ajudá-lo: cada aliado que gastar uma semana ao mesmo tempo que você adiciona uma semana ao tempo de sua ação."
  ),
  groupPower(
    "grupo-parede-de-escudos", "Parede de Escudos",
    "Se estiver usando um escudo, pode gastar uma ação de movimento para formar uma parede de escudos com um ou mais aliados adjacentes com este poder que também estejam usando escudos. Enquanto permanecerem adjacentes, os participantes da parede recebem +5 na Defesa e RD 5.",
    { activation: "active" },
    // Único da categoria com número FIXO. Ativo (custa a ação de movimento) e
    // condicionado ao escudo — as duas coisas que a ficha sabe conferir.
    [
      {
        type: "conditional",
        when: "empunhando-escudo",
        grants: [
          { type: "defense", value: 5 },
          { type: "resistance", damageType: "geral", value: 5 },
        ],
      },
    ]
  ),
  groupPower(
    "grupo-presenca-luminosa", "Presença Luminosa",
    "Todos os personagens com este poder podem gastar 2 PM. Se fizerem isso, até o fim da cena cada personagem pode usar o maior valor de cada perícia baseada em Carisma entre os personagens com este poder em suas rolagens."
  ),
  groupPower(
    "grupo-saude-coletiva", "Saúde Coletiva",
    "Sempre que você curar outro membro do grupo que também possui este poder, os PV recuperados aumentam em +2 por dado de cura."
  ),
  groupPower(
    "grupo-uma-mao-lava-a-outra", "Uma Mão Lava a Outra",
    "Quando faz um teste de perícia, você pode gastar 1 PM para rolar novamente esse teste. Você pode usar este poder um número de vezes por cena igual ao total de membros do grupo com este poder. Não funciona em cenas de combate.",
    { prerequisites: [{ type: "power", powerId: "grupo-mao-amiga" }] }
  ),
];
