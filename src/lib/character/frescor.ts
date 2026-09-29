// ============================================================
// FRESCOR DA FICHA — os dados vieram agora ou de um pré-carregamento?
// ============================================================
// Os links para a ficha usam `prefetch`: enquanto o jogador olha a lista, o
// Next já baixa o JavaScript da ficha (a parte lenta no celular) E os dados
// dela. Os dados pré-carregados ficam guardados por até 5 minutos — e numa
// mesa ao vivo isso é muito: o mestre aplica dano, e a ficha abriria com o PV
// antigo. Pior, se o jogador mexesse no PV em seguida, gravaria por cima.
//
// Por isso o servidor carimba a hora em que carregou a ficha, e o cliente,
// ao montar, decide se precisa buscar de novo. O critério é a IDADE do dado
// na montagem:
//   - navegação normal: o servidor renderizou depois do toque, então a idade
//     é só rede + render — poucos segundos;
//   - pré-carregamento: a idade inclui o tempo que o jogador passou na lista.
// Relógio do aparelho adiantado ou atrasado cai no "não sei" — e "não sei"
// busca de novo. Buscar à toa custa uma requisição; não buscar custa dado
// velho na mesa.

/** Idade máxima (ms) para considerar que os dados vieram de uma navegação normal. */
export const IDADE_MAXIMA_FRESCA = 3_000;
/** Tolerância para relógio do aparelho um pouco atrasado em relação ao servidor. */
const TOLERANCIA_RELOGIO = 2_000;

export function precisaDadosAtuais(carregadoEm: number, agora: number): boolean {
  const idade = agora - carregadoEm;
  return idade < -TOLERANCIA_RELOGIO || idade > IDADE_MAXIMA_FRESCA;
}
