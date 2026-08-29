// ============================================================
// CLASSIFICADOR — os poderes que citam custo em PM e não emitem grant
// ============================================================
//
// De onde vem a lista: `docs/revisao-pos-refatoracao.md` §2 contou 226 poderes
// sem grant cuja descrição cita "N PM" e concluiu que UMA capacidade — custo de
// PM + duração no contrato de Grant — destravaria os 226 de uma vez.
//
// Este script existe porque essa conclusão estava errada, e para que a versão
// corrigida seja AUDITÁVEL em vez de opinião: ele reproduz o mesmo universo e
// separa cada poder pela capacidade que o motor precisaria ter para expressá-lo.
// O resultado está lido em `docs/poderes-que-custam-pm.md`.
//
// A pergunta de cada balde não é "sobre o que é o poder", é **"o que o motor
// precisaria ganhar para implementar isto"** — porque é isso que decide o que
// construir primeiro. Um poder que impõe uma condição ao ALVO e um poder que
// invoca capangas não têm nada em comum tematicamente, mas os dois precisam da
// mesma coisa: um resolvedor que enxergue criaturas além da ficha aberta.
//
// A classificação é por palavra-chave sobre a descrição, então erra nas
// margens — um poder que diz "Ação completa + 1 PM" antes de prometer "+3m até
// o fim da cena" já caiu no balde errado uma vez. Os números servem para
// mostrar ORDEM DE GRANDEZA ("dezenas contra duas"), não para serem citados com
// precisão de unidade. Quem for agir sobre um balde, leia os poderes dele.
//
// Rodar: npx tsx scripts/classify-pm-powers.ts        (resumo)
//        npx tsx scripts/classify-pm-powers.ts --tudo (com os ids)

import { ALL_POWERS } from "../src/lib/data/powers";

// O universo: sem grant, com número na descrição, citando custo em PM.
// Encolhe sozinho conforme os poderes ganham grants — era 226 antes de
// Escudeiro ser implementado.
const universo = ALL_POWERS.filter(
  (p) =>
    (!p.grants || p.grants.length === 0) &&
    /\d/.test(p.description ?? "") &&
    /\d+\s*PM/.test(p.description ?? "")
);

// O efeito é de OUTRA criatura: aliado, invocação, montaria, alvo escolhido.
// A ficha derivada descreve UM personagem, então não há onde pousar o número.
const TERCEIROS =
  /aliad|parceir|companheir|escudeiro|invoca|convoca|capangas|criatura escolhida|todos os (aliados|participantes)|outra criatura|criatura (adjacente|em alcance)|montaria|do grupo|criaturas em|inimigos em|para uma criatura/i;

// O número é uma penalidade ou condição no ALVO, não um bônus seu.
const NO_ALVO =
  /(alvo|criatura|oponente|inimigo|inimigos)[^.]{0,80}\b(fica|ficam|testa|testam|sofre)\b|expulsa|comanda mortos|ignorar (a|qualquer) redução|redução de dano de um alvo/i;

// Um intervalo em que o efeito vale — o que "duração" significaria no contrato.
const DURACAO =
  /até o fim d(a|o) (cena|rodada|turno|encontro|dia)|por (uma|1|\d+) rodadas?|durante (a cena|o encontro)|duração sustentada|até o próximo dia/i;

// Um número somado a algo que a ficha já mostra.
const BONUS_PROPRIO =
  /\+\d+([,.]\d+)?\s*m?\s+(em |na |de |no |[A-Za-zÀ-ú])|receber \+\d|recebe \+\d|aumentar seu|seu deslocamento|redução de dano \d|RD \d/i;

// Altera uma magia/habilidade que você lança ou usa (custo, CD, alcance, tipo de
// dano, execução) — precisa de um resolvedor de conjuração, não de um agregado.
const MAGIA =
  /lança(r|ndo)? (uma |a |magia)|magia adicional|a CD para resistir|Canalizar Energia|magia (divina|arcana)|Raio Arcano|efeitos numéricos variáveis|pergaminho|círculo|poção|preparado|engenhoca|veneno|Música:|julgamento|postura de combate|Ataque Especial|Golpe Divino|Ataque Furtivo|custo (da|de|em) (magia|PM)|diminui em [–—-]?\d+ PM/i;

// Vale para UMA rolagem só (somar um atributo, rolar dois dados, trocar a
// perícia). Grant não serve: grant vale enquanto está ligado, e "ligado" aqui
// dura uma rolagem.
const ROLAGEM =
  /(neste|nesse|nessa|no|em um|a um|ao) teste|teste de perícia|rolar dois dados|role novamente|repetir um teste|dobrar seu bônus|substituir o atributo|escolher 10|treinado em uma perícia|proficiência com uma arma/i;

// PV/PM temporários e recuperação: estado de cena que o motor não guarda.
const RECURSO = /PM temporári|PV temporári|recupera(r)? (\d|PV|PM|1d)|curar \d+ PV/i;

export const BALDES = {
  ficha: "bônus na própria ficha, com custo e duração",
  terceiros: "efeito em terceiros (aliado, invocação, montaria)",
  alvo: "condição/efeito imposto ao alvo",
  magia: "modifica uma magia ou habilidade que você já usa",
  recurso: "recurso de cena (PV/PM temporário, recuperação)",
  rolagem: "modificador de UMA rolagem",
  acao: "ação/reação em combate",
} as const;

// A ordem importa: o primeiro balde é o único que "custo + duração" resolveria,
// e um poder que caiba nele TAMBÉM cita ação e reação ("Ação completa + 1 PM:
// … até o fim da cena"). Testar os outros antes o roubaria.
export function classificar(d: string): string {
  if (DURACAO.test(d) && BONUS_PROPRIO.test(d) && !TERCEIROS.test(d) && !NO_ALVO.test(d))
    return BALDES.ficha;
  if (TERCEIROS.test(d)) return BALDES.terceiros;
  if (NO_ALVO.test(d)) return BALDES.alvo;
  if (MAGIA.test(d)) return BALDES.magia;
  if (RECURSO.test(d)) return BALDES.recurso;
  if (ROLAGEM.test(d)) return BALDES.rolagem;
  return BALDES.acao;
}

const porBalde = new Map<string, { id: string; name: string }[]>();
for (const p of universo) {
  const k = classificar(p.description ?? "");
  porBalde.set(k, [...(porBalde.get(k) ?? []), { id: p.id, name: p.name }]);
}

const tudo = process.argv.includes("--tudo");
console.log(`[pm-powers] ${universo.length} poderes citam custo em PM e não emitem grant.\n`);
for (const [k, v] of [...porBalde].sort((a, z) => z[1].length - a[1].length)) {
  console.log(`${String(v.length).padStart(4)}  ${k}`);
  if (tudo) for (const p of v) console.log(`        ${p.id}`);
}
