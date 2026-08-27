// ============================================================
// ALLOWLIST — lacunas ACEITAS do check de poderes
// ============================================================
//
// Cada entrada é um `<powerId>::<regra>` que o check (scripts/check-power-grants.ts)
// encontraria e que decidimos NÃO fechar hoje, com o motivo ao lado. Entrada
// podre (poder renomeado, ou lacuna já fechada) faz o check falhar — a lista
// encolhe sozinha à medida que o vocabulário de grants cresce.
//
// Os dois motivos recorrentes:
//   • ATIVO/PM — o número só vale depois de gastar PM ou uma ação. `Power` já
//     tem `activation:"active"` (ver Combate Defensivo), mas não tem custo de PM
//     nem duração, então "+6m por uma rodada" ainda não cabe.
//   • TERCEIROS — o bônus é para aliados/parceiros, não para a própria ficha.

export const ACCEPTED_POWER_GRANT_GAPS = new Set<string>([
  // ── Ativo: gasta PM/ação ─────────────────────────────────────
  "bloqueio-com-escudo::resistance",        // RD igual ao escudo, por 1 PM, reagindo ao dano
  "asas-insetoides::movement",              // voo 9m por 1 PM até o fim do turno
  "empunhadura-rubra::skill",               // +1 em Luta por 1 PM até o fim da cena
  "classe-impeto::movement",                // +6m por 1 PM, por uma rodada
  "coureiro-reforco-de-couro::defense",     // ação completa + tibares, dura até a armadura ser danificada
  "guerreiro-romper-resistencias::resistance", // ignora a RD do ALVO, gastando 3 PM
  "ladino-contatos-no-submundo::skill",     // +5 em Investigação depois de 2 PM e um teste de Carisma
  "ladino-fuga-formidavel::movement",       // +3m até o fim da cena, por ação completa + 1 PM
  "inventor-homunculo::defense",            // o homúnculo concede o +2 sofrendo 1d6

  // ── Depende de vocabulário que ainda não existe ──────────────
  // "arma numa mão e nada na outra": o pipeline sabe da armadura e do escudo,
  // mas não expõe "mão secundária livre" ao registry de condições.
  "estilo-de-uma-arma::defense",
  // Substitui os números de Escaramuça (+2 → +5); somar os dois daria +7.
  // Precisa de "grant que sobrescreve outro", que o contrato não tem.
  "cacador-escaramuca-superior::defense",
  // Ataques desarmados ignoram RD do alvo — é redução do OUTRO, não sua.
  "lutador-punhos-de-adamante::resistance",

  // ── Falta catálogo ──────────────────────────────────────────
  // A magia vem do ANIMAL totêmico escolhido, e a lista de totens (animal →
  // magia) não existe no projeto. Sem ela, um choice de magia ofereceria o
  // catálogo inteiro, que é pior que a lacuna.
  "barbaro-totem-espiritual::spell-learning",

  // ── Terceiros ────────────────────────────────────────────────
  "clerigo-missa-escudo-divino::defense",   // o +1 é dos participantes da missa

  // ── Modelado de propósito em outro lugar ─────────────────────
  // O +2 em Intimidação é da ORIGEM Capanga (a marca pode ser tatuagem OU
  // adereço, e o bônus tem de ser o mesmo nos dois caminhos). Ver origins.ts,
  // `capanga:marca`, e o teste em engine/powerEffects.test.ts.
  "tatuagem-de-gangue::skill",
]);
