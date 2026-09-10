// ============================================================
// API Route: /api/characters — Next.js App Router
// Cria e lista personagens do usuário autenticado
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { entitledBooks } from "@/lib/entitlements";
import { characterFromDbRow, type DbCharacterRow } from "@/lib/character/fromDb";
import { vitaisDoMotor } from "@/lib/character/espelharVitais";

// Schema de validação para criação de personagem
const CreateCharacterSchema = z.object({
  name:     z.string().min(1).max(100),
  raceId:   z.string().uuid(),
  classId:  z.string().uuid(),
  // Não é uuid: God.id usa o mesmo slug do catálogo de código (ex.
  // "thyatis"), não um uuid gerado — ver prisma/seed.ts GODS.
  godId:    z.string().min(1).optional(),
  level:    z.number().int().min(1).max(20).default(1),
  baseStr:  z.number().int().min(1).max(30).default(10),
  baseDex:  z.number().int().min(1).max(30).default(10),
  baseCon:  z.number().int().min(1).max(30).default(10),
  baseInt:  z.number().int().min(1).max(30).default(10),
  baseWis:  z.number().int().min(1).max(30).default(10),
  baseCha:  z.number().int().min(1).max(30).default(10),
  // Sub-escolhas + estado de criação (origem, devoção, magias, inventário —
  // ver lib/character/creationState.ts). Formato próprio da store, não vale
  // a pena espelhar em zod campo a campo; só garante que é objeto (não
  // quebra a hidratação no GET se vier undefined/malformado do client).
  resolvedChoices: z.record(z.unknown()).default({}),
  creationState:   z.record(z.unknown()).default({}),
  // PV vindo do MOTOR do cliente (deriveCharacter → maxPv): PV base da classe
  // + pvPorNível × (nível−1) + Constituição + PV de grants. O fallback abaixo
  // (dado do dado de vida + mod de CON) não conhece nível nem grants, então
  // gravava um teto menor que o da ficha. Opcionais: um client antigo que não
  // os envie continua criando personagem.
  maxHp:     z.number().int().min(1).optional(),
  currentHp: z.number().int().optional(),
});

// Inclui todas as relações necessárias para a ficha
const CHARACTER_INCLUDE = {
  race: true,
  god: true,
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

  // `name` e `raceId` saem nomeados porque `createData` precisa deles como
  // chaves próprias (o resto vai no spread de `data`).
  //
  // Este destructuring já foi um workaround: com `strictNullChecks` desligado o
  // Zod inferia TODO campo de saída como opcional, e sem listá-los à mão o
  // CharacterUncheckedCreateInput não fechava. Com `strict: true` a inferência
  // é a correta e a obrigatoriedade vem do schema — ficou só a clareza.
  const { classId, name, raceId, godId, maxHp: clientMaxHp, currentHp: clientCurrentHp, ...data } = parsed.data;

  // Prisma conecta com role BYPASSRLS, então as policies de entitlement não
  // alcançam esta escrita — sem este gate, POST direto cria personagem com
  // raça/classe/deus de livro não licenciado.
  const books = await entitledBooks();
  const [raceData, classData, godData] = await Promise.all([
    prisma.race.findFirst({ where: { id: raceId, supplementSource: { in: books } } }),
    prisma.class.findFirst({ where: { id: classId, supplementSource: { in: books } } }),
    godId ? prisma.god.findFirst({ where: { id: godId, supplementSource: { in: books } } }) : null,
  ]);
  if (!raceData) {
    return NextResponse.json({ error: "Raça não encontrada" }, { status: 404 });
  }
  if (!classData) {
    return NextResponse.json({ error: "Classe não encontrada" }, { status: 404 });
  }
  if (godId && !godData) {
    return NextResponse.json({ error: "Divindade não encontrada" }, { status: 404 });
  }

  // Quando o client não manda o valor derivado, quem calcula é o MOTOR — o
  // mesmo que a ficha aberta usa.
  //
  // Aqui morava uma fórmula própria (`dado de vida + mod de CON`) que parecia
  // um fallback inofensivo e não era: usava o dado de vida onde a regra usa o
  // PV inicial da classe, e tirava o modificador da base crua, sem os bônus
  // raciais. Uma Arcanista élfica de CON 13 virava 6+1=7 em vez de 8+0=8, e
  // como nada recalculava o espelho, o número errado ficava no banco pra
  // sempre — era o que a sala mostrava.
  //
  // Derivar não pode derrubar a criação: se o motor engasgar com algum estado
  // de criação, o personagem ainda nasce — com o PV da classe, que é um número
  // da regra, e o espelho se corrige na primeira vez que a ficha for aberta
  // (ver lib/character/espelharVitais.ts).
  const paraOMotor = characterFromDbRow({
    ...data,
    id: "novo",
    userId: user.id,
    name,
    currentHp: 0,
    maxHp: 0,
    currentPm: null,
    maxPm: 0,
    race: raceData,
    god: godData ?? null,
    classes: [{ id: "nova", classLevel: data.level, class: classData }],
    inventory: [],
  } as unknown as DbCharacterRow);

  let doMotor: { maxHp: number; maxPm: number } | null = null;
  try {
    doMotor = vitaisDoMotor(
      paraOMotor,
      data.resolvedChoices as Record<string, never>,
      data.creationState
    );
  } catch {
    doMotor = null;
  }

  const maxHp = clientMaxHp ?? doMotor?.maxHp ?? classData.initialHp;
  const maxPm = doMotor?.maxPm ?? 0;
  const currentHp = Math.max(-maxHp, Math.min(clientCurrentHp ?? maxHp, maxHp));

  // Annotate as the unchecked variant so the raceId scalar (and other FK
  // scalars) are accepted; without it the spread defeats Prisma's XOR union
  // discrimination and TS resolves to the checked branch where raceId is `never`.
  const createData: Prisma.CharacterUncheckedCreateInput = {
    ...data,
    resolvedChoices: data.resolvedChoices as Prisma.InputJsonValue,
    creationState: data.creationState as Prisma.InputJsonValue,
    name,
    raceId,
    ...(godId ? { godId } : {}),
    userId: user.id,
    currentHp,
    maxHp,
    maxPm,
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
