import { NextRequest, NextResponse } from "next/server";
import { main as runSeed, prisma as seedPrisma } from "../../../../../prisma/seed";

// ponytail: rota temporária pra disparar prisma/seed.ts a partir da Vercel
// (a única rede que alcança o Supabase a partir deste ambiente de dev — ver
// docs/herois-arton-problems.md). Protegida por SEED_SECRET (env var da
// Vercel, não commitada). Apagar esta rota depois de rodar o seed.
//
// $disconnect() no finally é o que faltou na primeira versão desta rota —
// sem ele, o PrismaClient próprio de seed.ts ficava com a conexão aberta
// até o container serverless reciclar, contribuindo pro esgotamento do
// pool que derrubou o Auth mais tarde na mesma sessão.
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-seed-secret");
  if (!process.env.SEED_SECRET || secret !== process.env.SEED_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    await runSeed();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  } finally {
    await seedPrisma.$disconnect();
  }
}
