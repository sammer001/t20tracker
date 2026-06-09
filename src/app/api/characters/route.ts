// ============================================================
// API Route: /api/characters — Next.js App Router
// Cria e lista personagens do usuário autenticado
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { z } from "zod";

// Schema de validação para criação de personagem
const CreateCharacterSchema = z.object({
  name:     z.string().min(1).max(100),
  raceId:   z.string().uuid(),
  classId:  z.string().uuid(),
  level:    z.number().int().min(1).max(20).default(1),
  baseStr:  z.number().int().min(1).max(30).default(10),
  baseDex:  z.number().int().min(1).max(30).default(10),
  baseCon:  z.number().int().min(1).max(30).default(10),
  baseInt:  z.number().int().min(1).max(30).default(10),
  baseWis:  z.number().int().min(1).max(30).default(10),
  baseCha:  z.number().int().min(1).max(30).default(10),
});

// Inclui todas as relações necessárias para a ficha
const CHARACTER_INCLUDE = {
  race: true,
  classes: { include: { class: true } },
  inventory: { include: { item: true } },
} as const;

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const characters = await prisma.character.findMany({
    where: { userId: user.id },
    include: CHARACTER_INCLUDE,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(characters);
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = CreateCharacterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  // `name` and `raceId` are pulled out explicitly: with strictNullChecks off,
  // Zod infers every output field as optional, but Prisma requires these scalars
  // to be present. Listing them as required keys satisfies CharacterUncheckedCreateInput.
  const { classId, name, raceId, ...data } = parsed.data;

  // HP inicial = dado de vida máximo + mod CON
  const classData = await prisma.class.findUnique({ where: { id: classId } });
  if (!classData) {
    return NextResponse.json({ error: "Classe não encontrada" }, { status: 404 });
  }

  const hitDieMax = parseInt(classData.hitDie.replace("d", ""));
  const conMod = Math.floor((data.baseCon - 10) / 2);
  const maxHp = hitDieMax + conMod;

  // Annotate as the unchecked variant so the raceId scalar (and other FK
  // scalars) are accepted; without it the spread defeats Prisma's XOR union
  // discrimination and TS resolves to the checked branch where raceId is `never`.
  const createData: Prisma.CharacterUncheckedCreateInput = {
    ...data,
    name,
    raceId,
    userId: user.id,
    currentHp: maxHp,
    maxHp,
    classes: {
      create: { classId, classLevel: data.level },
    },
  };

  const character = await prisma.character.create({
    data: createData,
    include: CHARACTER_INCLUDE,
  });

  return NextResponse.json(character, { status: 201 });
}
