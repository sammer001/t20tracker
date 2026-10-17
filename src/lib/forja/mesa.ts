// ============================================================
// FORJA DA CAMPANHA — o que a mesa propôs, aprovou e recusou
// ============================================================
// Spec: docs/superpowers/specs/2026-09-30-forja-fase-1-design.md
//
// Organiza o que o banco devolve (mesa_homebrew + homebrew_content) na tela
// da campanha, e decide quem pode o quê. A regra de verdade é do banco —
// forja_propor/forja_decidir/forja_retirar recusam o que não pode —; aqui é
// só para a tela não oferecer botão que vai dar erro.

import type { RelacaoComMesa } from "./naFicha";
import type { TipoDaForja } from "./rascunho";

export interface ConteudoDaMesa {
  id: string;
  ownerId: string;
  kind: TipoDaForja;
  name: string;
  description: string;
  payload: unknown;
  version: number;
}

export interface RelacaoDaMesa extends RelacaoComMesa {
  homebrewId: string;
  propostoPor: string;
}

export interface CartaoDaForja {
  conteudo: ConteudoDaMesa;
  relacao: RelacaoDaMesa;
  autor: string;
  /** Aprovado antes e editado depois: a versão nova espera, a antiga vale. */
  editadoDepoisDeAprovado: boolean;
  podeDecidir: boolean;
  podeRetirar: boolean;
}

export interface ForjaDaMesa {
  pendentes: CartaoDaForja[];
  aprovados: CartaoDaForja[];
  recusados: CartaoDaForja[];
}

export function organizarForjaDaMesa(args: {
  relacoes: RelacaoDaMesa[];
  conteudos: ConteudoDaMesa[];
  nomes: Map<string, string>;
  meuUserId: string | null;
  isMestre: boolean;
}): ForjaDaMesa {
  const { relacoes, conteudos, nomes, meuUserId, isMestre } = args;
  const porId = new Map(conteudos.map((c) => [c.id, c]));
  const saida: ForjaDaMesa = { pendentes: [], aprovados: [], recusados: [] };

  for (const relacao of relacoes) {
    // Conteúdo que a RLS não deixou ler (apagado no meio do caminho): não há
    // o que mostrar.
    const conteudo = porId.get(relacao.homebrewId);
    if (!conteudo) continue;
    const meu = meuUserId !== null && conteudo.ownerId === meuUserId;
    const cartao: CartaoDaForja = {
      conteudo,
      relacao,
      autor: meu ? "você" : nomes.get(conteudo.ownerId) ?? "alguém que saiu da mesa",
      editadoDepoisDeAprovado: relacao.status === "proposto" && relacao.versaoAprovada !== null,
      podeDecidir: isMestre,
      podeRetirar: isMestre || meu,
    };
    if (relacao.status === "proposto") saida.pendentes.push(cartao);
    else if (relacao.status === "aprovado") saida.aprovados.push(cartao);
    else saida.recusados.push(cartao);
  }

  const porNome = (a: CartaoDaForja, b: CartaoDaForja) => a.conteudo.name.localeCompare(b.conteudo.name, "pt-BR");
  saida.pendentes.sort(porNome);
  saida.aprovados.sort(porNome);
  saida.recusados.sort(porNome);
  return saida;
}

/**
 * Minhas criações que dá para propor a esta mesa: as que ainda não estão
 * nela, e as recusadas (repropor depois de mexer). Pendente ou aprovada não
 * aparece — editar uma aprovada já a devolve à fila sozinha (trigger).
 */
export function paraPropor(meus: ConteudoDaMesa[], relacoes: RelacaoDaMesa[]): ConteudoDaMesa[] {
  return meus
    .filter((c) => {
      const r = relacoes.find((x) => x.homebrewId === c.id);
      return !r || r.status === "recusado";
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

// Os RPCs falam por código (raise exception 'nao_e_membro' etc.); a tela fala
// com gente.
const MENSAGENS: Record<string, string> = {
  nao_autenticado: "Sua sessão expirou. Entre de novo.",
  nao_e_membro: "Você não faz mais parte desta mesa.",
  mesa_arquivada: "Esta mesa está arquivada — não recebe propostas.",
  conteudo_nao_encontrado: "Esse conteúdo não existe mais na sua Forja.",
  nao_e_mestre: "Só o mestre da mesa decide.",
  proposta_nao_encontrada: "Essa proposta não está mais na mesa.",
  sem_permissao: "Só o mestre ou o autor podem tirar isso da mesa.",
};

export function mensagemDoErroDaForja(e: unknown): string {
  const texto = typeof e === "object" && e !== null && "message" in e ? String((e as { message: unknown }).message) : String(e);
  for (const [codigo, mensagem] of Object.entries(MENSAGENS)) {
    if (texto.includes(codigo)) return mensagem;
  }
  return "Não deu certo agora. Tente de novo em instantes.";
}
