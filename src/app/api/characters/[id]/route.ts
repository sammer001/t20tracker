// ============================================================
// API Route: /api/characters/[id] — atualiza/deleta um personagem do usuário
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { entitledBooks } from "@/lib/entitlements";

// Todo campo opcional — PATCH aceita atualizar qualquer subconjunto. raceId/
// classId ficam de fora de propósito: trocar raça/classe depois de criado
// invalida perícias/inventário/proficiências derivados delas, o que pede um
// fluxo próprio (não um PATCH solto), então não são editáveis por aqui.
// creationState é SUBSTITUÍDO por inteiro (não mesclado) — o client sempre
// manda o blob inteiro reconstruído da store viva (serializeCreationState),
// igual ao POST de criação, então mesclar no servidor só adicionaria risco
// sem ganho.
const UpdateCharacterSchema = z.object({
  name:     z.string().min(1).max(100).optional(),
  level:    z.number().int().min(1).max(20).optional(),
  baseStr:  z.number().int().min(1).max(30).optional(),
  baseDex:  z.number().int().min(1).max(30).optional(),
  baseCon:  z.number().int().min(1).max(30).optional(),
  baseInt:  z.number().int().min(1).max(30).optional(),
  baseWis:  z.number().int().min(1).max(30).optional(),
  baseCha:  z.number().int().min(1).max(30).optional(),
  currentHp: z.number().int().optional(),
  maxHp:     z.number().int().optional(),
  // PM: play-state + espelho do motor, mesma dupla do PV.
  currentPm: z.number().int().min(0).nullable().optional(),
  maxPm:     z.number().int().min(0).optional(),
  godId:    z.string().min(1).nullable().optional(),
  resolvedChoices: z.record(z.unknown()).optional(),
  creationState:   z.record(z.unknown()).optional(),
});

const CHARACTER_INCLUDE = {
  race: true,
  god: true,
  classes: { include: { class: true } },
  inventory: { include: { item: true } },
} as const;

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await prisma.character.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Personagem não encontrado" }, { status: 404 });

  const body = await request.json();
  const parsed = UpdateCharacterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { godId, resolvedChoices, creationState, ...rest } = parsed.data;

  // Mesmo gate do POST: Prisma tem BYPASSRLS, então um deus de livro não
  // licenciado só fica de fora se checarmos aqui.
  if (godId) {
    const books = await entitledBooks();
    const godData = await prisma.god.findFirst({ where: { id: godId, supplementSource: { in: books } } });
    if (!godData) return NextResponse.json({ error: "Divindade não encontrada" }, { status: 404 });
  }

  const data: Prisma.CharacterUncheckedUpdateInput = {
    ...rest,
    ...(godId !== undefined ? { godId } : {}),
    ...(resolvedChoices !== undefined ? { resolvedChoices: resolvedChoices as Prisma.InputJsonValue } : {}),
    ...(creationState !== undefined ? { creationState: creationState as Prisma.InputJsonValue } : {}),
  };

  const character = await prisma.character.update({
    where: { id },
    data,
    include: CHARACTER_INCLUDE,
  });

  return NextResponse.json(character);
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // deleteMany (não delete) escopa a exclusão ao dono na mesma query — sem
  // isso, um findFirst+delete separado deixaria uma janela onde o dono real
  // seria checado, mas o delete em si não. CharacterClass/CharacterInventory
  // caem junto via onDelete: Cascade no schema.
  const { count } = await prisma.character.deleteMany({ where: { id, userId: user.id } });
  if (count === 0) return NextResponse.json({ error: "Personagem não encontrado" }, { status: 404 });

  return NextResponse.json({ ok: true });
}
