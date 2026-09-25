// ============================================================
// Lista personagens salvos ANTES do fix de persistência de
// classTrainedSkills/intTrainedSkills (ver commit "fix(ficha): perícias
// escolhidas no passo Perícias sumiam ao recarregar").
// ============================================================
// Esses personagens têm creation_state sem as chaves classTrainedSkills/
// intTrainedSkills — não dá pra recuperar QUAIS perícias foram escolhidas
// (o dado nunca chegou a ser salvo), só detectar QUEM foi afetado, pra
// avisar o jogador ou corrigir na mão reabrindo o personagem e marcando
// de novo as perícias que faltam.
//
// Rodar: npx tsx scripts/find-missing-trained-skills.ts

import { prisma } from "../src/lib/prisma";

async function main() {
  const characters = await prisma.character.findMany({
    select: {
      id: true,
      name: true,
      userId: true,
      createdAt: true,
      creationState: true,
      classes: { include: { class: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const affected = characters.filter((c) => {
    const cs = c.creationState as Record<string, unknown> | null;
    if (!cs || typeof cs !== "object") return false;
    return !("classTrainedSkills" in cs) || !("intTrainedSkills" in cs);
  });

  if (affected.length === 0) {
    console.log("✅ Nenhum personagem afetado — todos já têm classTrainedSkills/intTrainedSkills salvas.");
    return;
  }

  console.log(`⚠️  ${affected.length} de ${characters.length} personagens afetados (salvos antes do fix):\n`);
  for (const c of affected) {
    const className = c.classes[0]?.class.name ?? "?";
    const budget = c.classes[0]?.class.flexibleSkillChoices ?? 0;
    console.log(
      `  - ${c.name} (${className}, orçamento de classe: ${budget}) — id=${c.id} userId=${c.userId} criado em ${c.createdAt.toISOString().slice(0, 10)}`
    );
  }
  console.log(
    "\nNão dá pra recuperar automaticamente QUAIS perícias foram escolhidas — o dado nunca foi salvo. " +
    "Avise os donos desses personagens (userId acima) pra reabrirem a ficha e conferirem/marcarem de novo " +
    "as perícias treinadas que estiverem faltando."
  );
}

// Falha (banco fora, credencial errada) sai com código 1. Com
// `.catch(console.error)` o script imprimia o erro e saía com 0 — quem o
// encadeasse num job leria "nenhum personagem afetado".
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
