// ============================================================
// PODERES EXCLUSIVOS DE ORIGEM — category: "granted"
// ============================================================
// Features que só existem dentro de uma origem específica. A categoria
// "granted" as mantém FORA dos pools de query (combat/tormenta).

import type { Power } from "../../../types/powers";

export const ORIGIN_POWERS: Power[] = [
  { id: "membro-da-igreja", name: "Membro da Igreja", category: "granted", prerequisites: [], grants: [], description: "Você consegue hospedagem e informação em qualquer templo de sua divindade, para você e seus aliados." },
  { id: "amigo-especial", name: "Amigo Especial", category: "granted", prerequisites: [], grants: [], description: "Você recebe +5 em testes de Adestramento com animais comuns. Além disso, possui um animal de estimação que o auxilia e o acompanha em suas aventuras. Em termos de jogo, é um aliado que fornece +2 em uma perícia a sua escolha (exceto Luta ou Pontaria e aprovada pelo mestre) e não conta em seu limite de aliados." },
  { id: "lembrancas-graduais", name: "Lembranças Graduais", category: "granted", prerequisites: [], grants: [], description: "Durante suas aventuras, em determinados momentos a critério do mestre, você pode fazer um teste de Sabedoria (CD 10) para reconhecer pessoas, criaturas ou lugares que tenha encontrado antes de perder a memória." },
  { id: "sangue-azul", name: "Sangue Azul", category: "granted", prerequisites: [], grants: [], description: "Você tem alguma influência política, suficiente para ser tratado com mais leniência pela guarda, conseguir uma audiência com o nobre local etc." },
  { id: "frutos-do-trabalho", name: "Frutos do Trabalho", category: "granted", prerequisites: [], grants: [], description: "Quando passa em um teste de Ofício para Sustento, você recebe o dobro do dinheiro." },
  { id: "dom-artistico", name: "Dom Artístico", category: "granted", prerequisites: [], grants: [], description: "Quando usa a perícia Atuação para fazer uma apresentação e passa no teste, você ganha o dobro de tibares." },
  { id: "esse-cheiro", name: "Esse Cheiro...", category: "granted", prerequisites: [], grants: [], description: "Você recebe +2 em Fortitude e passa automaticamente em testes de Ofício (alquimia) para identificar itens alquímicos." },
  { id: "a-prova-de-tudo", name: "À Prova de Tudo", category: "granted", prerequisites: [], grants: [], description: "Você não sofre penalidade em deslocamento e Sobrevivência por clima ruim e por terreno difícil natural." },
  { id: "confissao", name: "Confissão", category: "granted", prerequisites: [], grants: [], description: "Você pode usar Intimidação para obter informação sem custo (veja Investigação)." },
  { id: "truque-de-magica", name: "Truque de Mágica", category: "granted", prerequisites: [], grants: [], description: "Você pode lançar Explosão de Chamas, Hipnotismo ou Imagem Silenciosa (escolha uma). Seu atributo-chave para esta magia é Carisma." },
  { id: "punguista", name: "Punguista", category: "granted", prerequisites: [], grants: [], description: "Você recebe +2 em Ladinagem e pode usar esta perícia para roubar objetos que estejam sendo segurados ou vestidos por outras pessoas." },
  { id: "medico-de-campo", name: "Médico de Campo", category: "granted", prerequisites: [], grants: [], description: "Você não sofre penalidade em testes de Cura por não usar um kit de medicamentos." },
  { id: "busca-interior", name: "Busca Interior", category: "granted", prerequisites: [], grants: [], description: "Você pode gastar 1 PM para somar sua Sabedoria em um teste de qualquer perícia." },
  { id: "palpite-fundamentado", name: "Palpite Fundamentado", category: "granted", prerequisites: [], grants: [], description: "Você pode gastar 1 PM para fazer um teste de perícia baseada em Inteligência ou Sabedoria na qual não seja treinado usando o seu bônus de Inteligência." },
  { id: "agua-no-feijao", name: "Água no Feijão", category: "granted", prerequisites: [], grants: [], description: "Uma vez por dia, você pode cozinhar uma refeição durante um descanso. Você e todos os aliados que comerem recuperam 1d6 PV adicionais." },
  { id: "cultura-exotica", name: "Cultura Exótica", category: "granted", prerequisites: [], grants: [], description: "Você pode gastar 1 PM para declarar que conhece um costume local ou tem um conhecimento peculiar que ajuda em uma situação, recebendo +2 em um teste social ou de perícia relacionado a culturas." },
  { id: "pao-e-circo", name: "Pão e Circo", category: "granted", prerequisites: [], grants: [], description: "Sua fama na arena lhe concede vantagens. Quando em vilas ou cidades, você pode usar Atuação para sustento e estalagem com grande facilidade." },
  { id: "detetive", name: "Detetive", category: "granted", prerequisites: [], grants: [], description: "Você recebe +2 em Investigação e pode usar esta perícia em conjunto com Sabedoria ou Inteligência (o que for maior)." },
  { id: "desejo-de-liberdade", name: "Desejo de Liberdade", category: "granted", prerequisites: [], grants: [], description: "Você recebe +5 em testes para escapar de agarrões ou amarras. Além disso, recebe +2 em testes de Vontade contra efeitos de encantamento." },
];
