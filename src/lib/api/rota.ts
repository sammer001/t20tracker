// ============================================================
// O PREÂMBULO DAS ROTAS, UMA VEZ SÓ
// ============================================================
// Toda rota autenticada deste app repetia o mesmo bloco antes de dizer o que
// fazia: criar o client do Supabase, pegar o usuário, devolver 401 se não
// houver. Cinco handlers, cinco cópias.
//
// Mas o ganho maior não é a repetição — são dois defeitos que a repetição
// escondia, e que nenhuma rota tratava:
//
//   1. `await request.json()` SEM PROTEÇÃO. Corpo malformado lança ANTES do
//      safeParse do zod e vira 500 com stack trace, onde deveria ser 400.
//   2. NENHUM try/catch. Uma violação de constraint do Prisma, um timeout de
//      conexão, qualquer coisa que o handler lance sai como 500 não tratado,
//      sem log nosso e com detalhe interno no corpo da resposta.
//
// Os corpos de erro são PRESERVADOS como estão. As rotas divergem — characters
// devolve {error:"Unauthorized"}, iniciativa devolve {error:"not_authenticated"}
// — e isso não é descuido a corrigir de passagem: a tela de iniciativa mapeia
// esses códigos para mensagens de usuário (ver mesas/[id]/iniciativa/page.tsx,
// const ERROS). Uniformizar é mudança de contrato, e merece o próprio commit.

import { NextRequest, NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import type { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ContextoDaRota<B> {
  user: User;
  /** Corpo já validado pelo schema. `undefined` quando a rota não declara um. */
  body: B;
  /** Segmentos dinâmicos da rota ([id] etc.), já aguardados. */
  params: Record<string, string>;
  request: NextRequest;
}

interface Config<S extends z.ZodTypeAny | undefined> {
  /** Schema do corpo. Sem ele, a rota não lê o corpo (GET, DELETE). */
  schema?: S;
  /** Corpo do 401 desta rota — ver a nota sobre contrato no topo. */
  naoAutenticado?: unknown;
}

type Body<S> = S extends z.ZodTypeAny ? z.infer<S> : undefined;

/**
 * Envolve um handler com autenticação, leitura protegida do corpo, validação e
 * tratamento de erro. O handler recebe o que sobrou: usuário, corpo válido e
 * params — e cuida só da regra de negócio.
 */
export function rotaAutenticada<S extends z.ZodTypeAny | undefined = undefined>(
  config: Config<S>,
  handler: (ctx: ContextoDaRota<Body<S>>) => Promise<Response>
) {
  return async function (
    request: NextRequest,
    ctx?: { params?: Promise<Record<string, string>> }
  ): Promise<Response> {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        config.naoAutenticado ?? { error: "Unauthorized" },
        { status: 401 }
      );
    }

    let body: unknown = undefined;
    if (config.schema) {
      let cru: unknown;
      try {
        cru = await request.json();
      } catch {
        // JSON quebrado é erro de quem chamou, não do servidor.
        return NextResponse.json({ error: "Corpo inválido: JSON malformado" }, { status: 400 });
      }
      const parsed = config.schema.safeParse(cru);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
      }
      body = parsed.data;
    }

    try {
      const params = (await ctx?.params) ?? {};
      return await handler({ user, body: body as Body<S>, params, request });
    } catch (e) {
      // O detalhe fica no log do servidor; o cliente recebe só que falhou.
      // Vazar mensagem de erro do Prisma expõe nome de tabela e de constraint.
      // `nextUrl` vem do NextRequest e em produção sempre existe — mas ler
      // direto fazia o PRÓPRIO tratador de erro lançar quando não existisse,
      // trocando um 500 tratado por um crash não tratado. Um handler de erro
      // não pode ter caminho de falha.
      const rota = request.nextUrl?.pathname ?? request.url;
      console.error("[api]", request.method, rota, e);
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  };
}
