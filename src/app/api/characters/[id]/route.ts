// ============================================================
// API Route: /api/characters/[id] — lê/atualiza/deleta um personagem do usuário
// ============================================================

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { entitledBooks } from "@/lib/entitlements";
import { CHARACTER_INCLUDE } from "@/lib/character/include";
import { characterFromDbRow, type DbCharacterRow } from "@/lib/character/fromDb";
import { rotaAutenticada } from "@/lib/api/rota";
import { camposDeAtributosBase, ValorDeAtributoBase } from "@/lib/character/atributosSchema";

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
  ...camposDeAtributosBase(ValorDeAtributoBase.optional()),
  currentHp: z.number().int().optional(),
  maxHp:     z.number().int().optional(),
  // PM: play-state + espelho do motor, mesma dupla do PV.
  currentPm: z.number().int().min(0).nullable().optional(),
  maxPm:     z.number().int().min(0).optional(),
  godId:    z.string().min(1).nullable().optional(),
  resolvedChoices: z.record(z.unknown()).optional(),
  creationState:   z.record(z.unknown()).optional(),
});


export const PATCH = rotaAutenticada({ schema: UpdateCharacterSchema }, async ({ user, body, params }) => {
  const { id } = params;

  const existing = await prisma.character.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Herói não encontrado" }, { status: 404 });

  const { godId, resolvedChoices, creationState, ...rest } = body;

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
});

// Leitura da ficha do PRÓPRIO usuário, no formato que o motor consome. Existe
// para a prévia do editor da Forja, que aplica um poder/item num herói
// escolhido e deriva no navegador. Ver a ficha de outra pessoa (o mestre) é
// outro caminho, com outro gate — carregarFichaVisivel, nas páginas.
export const GET = rotaAutenticada({}, async ({ user, params }) => {
  const character = await prisma.character.findFirst({
    where: { id: params.id, userId: user.id },
    include: CHARACTER_INCLUDE,
  });
  if (!character) return NextResponse.json({ error: "Herói não encontrado" }, { status: 404 });
  const { resolvedChoices, creationState, ...rest } = character;
  return NextResponse.json({
    character: characterFromDbRow(rest as unknown as DbCharacterRow),
    resolvedChoices,
    creationState,
  });
});

export const DELETE = rotaAutenticada({}, async ({ user, params }) => {
  const { id } = params;

  // deleteMany (não delete) escopa a exclusão ao dono na mesma query — sem
  // isso, um findFirst+delete separado deixaria uma janela onde o dono real
  // seria checado, mas o delete em si não. CharacterClass/CharacterInventory
  // caem junto via onDelete: Cascade no schema.
  const { count } = await prisma.character.deleteMany({ where: { id, userId: user.id } });
  if (count === 0) return NextResponse.json({ error: "Herói não encontrado" }, { status: 404 });

  return NextResponse.json({ ok: true });
});
