// ─── Need / greed ──────────────────────────────────────────────
// Lógica pura da votação por um item disputado. A decisão de verdade acontece
// em encerrar_disputa() (transação, d100 do servidor, entrega do item); esta
// versão é a que a TELA usa: mostra quem está ganhando, quem falta votar,
// quanto tempo resta e como o item foi parar na mão de alguém.
//
// Regras (spec): hierarquia need > greed > pass, d100 dentro do grupo
// vencedor, empate desempata só entre os empatados, e quem não vota até o
// prazo conta como pass.

export type EscolhaNeedGreed = "need" | "greed" | "pass";

export type Disputa = {
  id: string;
  item_id: string;
  container_id: string;
  status: "aberta" | "encerrada";
  prazo: string | null;
  vencedor_user_id: string | null;
  vencedor_character_id: string | null;
  desfecho: "need" | "greed" | "ninguem" | null;
  created_at: string;
  encerrada_em: string | null;
};

export type VotoDaDisputa = {
  id: string;
  dispute_id: string;
  user_id: string;
  character_id: string | null;
  escolha: EscolhaNeedGreed;
  rolagem: number | null;
  desempate: number | null;
  created_at: string;
};

export const ROTULO_ESCOLHA: Record<EscolhaNeedGreed, string> = {
  need: "Preciso",
  greed: "Cobiço",
  pass: "Passo",
};

export const EXPLICACAO_ESCOLHA: Record<EscolhaNeedGreed, string> = {
  need: "Meu personagem usa isto de verdade — tem prioridade sobre quem só cobiça.",
  greed: "Quero, mas cedo pra quem precisa.",
  pass: "Não quero. Quem não votar até o fim conta como passe.",
};

/** A rolagem que vale: a do desempate, quando houve. */
export function rolagemValida(voto: VotoDaDisputa): number | null {
  return voto.desempate ?? voto.rolagem;
}

export type ResultadoDaDisputa = {
  grupo: "need" | "greed" | "ninguem";
  vencedor: VotoDaDisputa | null;
  /** Mais de um no topo: o banco vai (ou foi) rolar de novo só entre eles. */
  empatados: VotoDaDisputa[];
};

/**
 * Espelha a decisão do banco a partir dos votos conhecidos. Serve pra prévia
 * ("quem está ganhando agora") e pra explicar o resultado depois de encerrada.
 */
export function resolverDisputa(votos: VotoDaDisputa[]): ResultadoDaDisputa {
  const doGrupo = (escolha: "need" | "greed") =>
    votos.filter((v) => v.escolha === escolha && rolagemValida(v) !== null);

  const candidatos = doGrupo("need").length > 0 ? doGrupo("need") : doGrupo("greed");
  if (candidatos.length === 0) return { grupo: "ninguem", vencedor: null, empatados: [] };

  const grupo = candidatos[0].escolha as "need" | "greed";

  // Houve desempate? Então a decisão aconteceu SÓ entre quem rolou de novo — e
  // é entre eles que se compara. Sem esse recorte, alguém que nem estava
  // empatado (rolagem alta, mas abaixo do topo) apareceria como vencedor
  // quando os empatados tirassem números baixos na re-rolagem.
  const rerrolaram = candidatos.filter((v) => v.desempate !== null);
  const chave = rerrolaram.length > 0 ? rerrolaram : candidatos;

  const melhor = Math.max(...chave.map((v) => rolagemValida(v) as number));
  const empatados = chave.filter((v) => rolagemValida(v) === melhor);

  return {
    grupo,
    vencedor: empatados.length === 1 ? empatados[0] : null,
    empatados: empatados.length > 1 ? empatados : [],
  };
}

/** Quem ainda não apareceu na votação (e, no fim do prazo, vira passe). */
export function faltamVotar<T extends { userId: string }>(
  elegiveis: T[],
  votos: VotoDaDisputa[]
): T[] {
  const votaram = new Set(votos.map((v) => v.user_id));
  return elegiveis.filter((e) => !votaram.has(e.userId));
}

/** Segundos restantes; null quando a mesa configurou "sem timer". */
export function segundosRestantes(disputa: Disputa, agora: number): number | null {
  if (!disputa.prazo) return null;
  const fim = Date.parse(disputa.prazo);
  if (!Number.isFinite(fim)) return null;
  return Math.max(0, Math.ceil((fim - agora) / 1000));
}

/**
 * A votação pode ser encerrada agora?
 * - prazo vencido, ou
 * - todos os elegíveis já votaram, ou
 * - é o mestre (que encerra na mão, e é a única saída quando não há timer).
 */
export function podeEncerrar(
  disputa: Disputa,
  elegiveis: number,
  votos: number,
  isMestre: boolean,
  agora: number
): boolean {
  if (disputa.status !== "aberta") return false;
  if (isMestre) return true;
  if (votos >= elegiveis && elegiveis > 0) return true;
  const restam = segundosRestantes(disputa, agora);
  return restam !== null && restam <= 0;
}

/** Texto do resultado, já com o nome de quem levou. */
export function descreverDesfecho(
  disputa: Disputa,
  nomeDoVencedor: string | null
): string {
  if (disputa.status !== "encerrada") return "Votação em andamento.";
  if (disputa.desfecho === "ninguem") return "Ninguém quis o item — ele continua no baú.";
  const como = disputa.desfecho === "need" ? "precisando" : "cobiçando";
  return nomeDoVencedor
    ? `${nomeDoVencedor} levou o item, ${como} e com a maior rolagem.`
    : `Item entregue a quem tirou a maior rolagem entre quem estava ${como}.`;
}

/** Mensagens dos erros dos RPCs de disputa. */
const ERROS: Record<string, string> = {
  disputa_ja_aberta: "Esse item já está em disputa.",
  disputa_encerrada: "A votação já foi encerrada.",
  disputa_em_andamento: "A votação ainda está de pé — espere o prazo ou todos votarem.",
  prazo_encerrado: "O prazo acabou antes do seu voto — vale como passe.",
  ja_votou: "Você já votou nesta disputa.",
  escolha_invalida: "Escolha inválida.",
  item_em_disputa: "Esse item está em votação — espere o resultado.",
  sem_personagem: "Você está na mesa sem personagem — não dá pra disputar itens.",
  not_the_mestre: "Só o mestre da mesa faz isso.",
  disputa_inexistente: "Essa votação não existe mais.",
};

export function mensagemDeErroDaDisputa(erro: unknown): string | null {
  const bruta =
    typeof erro === "string"
      ? erro
      : typeof (erro as { message?: unknown } | null)?.message === "string"
        ? (erro as { message: string }).message
        : "";
  for (const [chave, mensagem] of Object.entries(ERROS)) {
    if (bruta.includes(chave)) return mensagem;
  }
  return null;
}
