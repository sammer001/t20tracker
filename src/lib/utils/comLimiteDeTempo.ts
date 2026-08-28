/**
 * Desiste de uma promessa que demora demais.
 *
 * Existe por um caso concreto: com o Supabase inalcançável, uma chamada do
 * client pode simplesmente não resolver (as requisições ficam na fila do lock
 * de auth), e a tela fica presa num "Carregando…" eterno, sem erro e sem saída.
 * Melhor assumir a derrota e oferecer "tentar de novo".
 *
 * A promessa original continua correndo — isto é sobre o que a TELA faz, não
 * sobre cancelar a requisição.
 */
export function comLimiteDeTempo<T>(
  promessa: Promise<T>,
  ms: number,
  mensagem = "tempo_esgotado"
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const relogio = setTimeout(() => reject(new Error(mensagem)), ms);
    promessa.then(
      (valor) => {
        clearTimeout(relogio);
        resolve(valor);
      },
      (erro) => {
        clearTimeout(relogio);
        reject(erro);
      }
    );
  });
}
