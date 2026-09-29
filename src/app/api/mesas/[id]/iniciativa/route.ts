// ============================================================
// API Route: /api/mesas/[id]/iniciativa — o jogador rola a dele
// ============================================================
// Por que uma rota, e não um RPC como o resto do loot: o número não é 1d20, é
// 1d20 + o modificador da perícia Iniciativa, que só o MOTOR sabe calcular
// (treinamento, DES, itens, poderes, tamanho). O motor é TypeScript, então
// quem tem que rolar é o servidor Node — não o banco, e não o cliente.
//
// Isso também é o que torna o número confiável: o cliente não manda dado nem
// bônus, só pede pra rolar. As duas parcelas ficam gravadas separadas pra mesa
// conferir a conta.

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { characterFromDbRow, type DbCharacterRow } from "@/lib/character/fromDb";
import { derivarFichaSalva } from "@/lib/character/derivarFichaSalva";
import { INITIATIVE_SKILL } from "@/lib/constants/skills";
import { rollFormula } from "@/lib/dice";
import type { Grant } from "@/types/grants";
import { rotaAutenticada } from "@/lib/api/rota";

export const dynamic = "force-dynamic";

// O 401 desta rota é `not_authenticated`, e não o `Unauthorized` das rotas de
// personagem: a tela de iniciativa mapeia os códigos desta rota para mensagens
// (ver mesas/[id]/iniciativa/page.tsx, const ERROS). Uniformizar seria mudança
// de contrato.
export const POST = rotaAutenticada(
  { naoAutenticado: { error: "not_authenticated" } },
  async ({ user, params }) => {
  const mesaId = params.id;

  // A rota não recebe corpo — o cliente só PEDE pra rolar; dado e bônus são do
  // servidor. Por isso nenhum schema acima.
  const supabase = await createSupabaseServerClient();

  // Membro da mesa, com personagem: a RLS de mesa_members já limita a leitura
  // a quem é da mesa, então uma linha aqui é prova de participação.
  const { data: membro } = await supabase
    .from("mesa_members")
    .select("role, character_id")
    .eq("mesa_id", mesaId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membro) return NextResponse.json({ error: "not_a_member" }, { status: 403 });
  // Antes travava quem conduz a mesa (role !== 'jogador'): fazia sentido
  // enquanto só jogador tinha personagem vinculado. Agora o mestre também pode
  // ter um personagem de apoio na campanha (ver FerramentasDoMestre → "Criar
  // personagem"), e a regra vira a mesma pra todo mundo: tem ficha, rola a
  // própria; não tem, entra pela mão de quem conduz.
  if (!membro.character_id) {
    return NextResponse.json({ error: "sem_personagem" }, { status: 400 });
  }

  // Combate já em andamento não aceita rolagem nova: quem chegou atrasado entra
  // pela mão do mestre, no lugar que ele decidir.
  const { data: estado } = await supabase
    .from("mesa_iniciativa")
    .select("turno_de")
    .eq("mesa_id", mesaId)
    .maybeSingle();
  if (estado?.turno_de) {
    return NextResponse.json({ error: "combate_ja_comecou" }, { status: 409 });
  }

  const personagem = await prisma.character.findFirst({
    where: { id: membro.character_id, userId: user.id },
    include: {
      race: true,
      god: true,
      classes: { include: { class: true } },
      inventory: { include: { item: true } },
    },
  });
  if (!personagem) return NextResponse.json({ error: "character_not_owned" }, { status: 403 });

  const { resolvedChoices, creationState, ...resto } = personagem;
  const derivado = derivarFichaSalva(
    characterFromDbRow(resto as unknown as DbCharacterRow),
    resolvedChoices as Record<string, Grant[]>,
    creationState
  );

  const bonus = derivado?.skillModifiers?.[INITIATIVE_SKILL] ?? 0;
  const dado = rollFormula("1d20").total;
  const valor = dado + bonus;

  // Escrita via Prisma (BYPASSRLS), mesmo padrão do resto do servidor: a
  // policy da tabela é mestre-only de propósito, e é a autorização acima que
  // libera este caso. Uma linha por jogador — rolar de novo substitui.
  const entrada = await prisma.$queryRaw<
    Array<{
      id: string;
      mesa_id: string;
      nome: string;
      valor: number;
      dado: number | null;
      bonus: number | null;
      character_id: string | null;
      user_id: string | null;
      created_at: Date;
    }>
  >`
    insert into public.mesa_iniciativa_entradas
      (mesa_id, nome, valor, dado, bonus, character_id, user_id)
    values
      (${mesaId}::uuid, ${personagem.name}, ${valor}, ${dado}, ${bonus},
       ${membro.character_id}, ${user.id}::uuid)
    on conflict (mesa_id, user_id) where user_id is not null
    do update set nome = excluded.nome,
                  valor = excluded.valor,
                  dado = excluded.dado,
                  bonus = excluded.bonus,
                  character_id = excluded.character_id,
                  created_at = now()
    returning id, mesa_id, nome, valor, dado, bonus, character_id, user_id, created_at
  `;

  return NextResponse.json({
    entrada: entrada[0],
    rolagem: { dado, bonus, total: valor, pericia: INITIATIVE_SKILL },
  });
  }
);
