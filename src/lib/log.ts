// ============================================================
// REGISTRO DE FALHA — o erro que a tela engole não some do log
// ============================================================
// Vários pontos do app escolhem, de propósito, NÃO derrubar nada quando algo
// falha: a nav cai para deslogada se o Supabase não responde, a ficha segue
// com os vitais do banco se a reconciliação com o motor falha, a sala usa a
// config padrão se a leitura falha. A degradação é certa; o que estava errado
// era ela ser MUDA — um `catch {}` que descarta o erro faz uma falha
// sistemática parecer comportamento normal, e ninguém fica sabendo.
//
// Formato fixo (`[onde]`, contexto, erro) para dar para filtrar no log da
// Vercel ou no console do navegador. O erro vai inteiro, com stack.
//
// Onde o silêncio é a resposta certa — localStorage indisponível, cookie em
// Server Component, JSON de storage corrompido — o catch continua vazio, com
// um comentário dizendo por quê.

export function registrarFalha(onde: string, erro: unknown, contexto?: Record<string, unknown>): void {
  if (contexto) console.error(`[${onde}]`, contexto, erro);
  else console.error(`[${onde}]`, erro);
}
