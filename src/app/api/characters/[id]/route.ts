// ============================================================
// API Route: /api/characters/[id] — deleta um personagem do usuário
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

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
