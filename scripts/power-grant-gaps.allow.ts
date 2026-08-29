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
//     tem `activation:"active"` e `pmCost` (o dock mostra o preço), mas o GRANT
//     não tem duração, então "+6m por uma rodada" ainda não cabe: um grant
//     ligado vale até ser desligado, e "uma rodada" não é isso.
//     Quantas destas entradas uma duração fecharia, e o que os outros poderes
//     que citam PM realmente precisam: docs/poderes-que-custam-pm.md.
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
  // Passo das Águas ainda não existe no catálogo de magias; sem a entrada, o
  // grant apontaria para um spellId inexistente.
  "bucaneiro-pernas-do-mar-aprimoradas::spell-learning",

  // ── Ativo: transformação temporária do próprio corpo ────────
  // "+3m ao esticar as pernas" e "+5 em Furtividade virando pilha de ossos"
  // duram enquanto a forma durar e custam PM — o motor não tem efeito
  // temporário de cena.
  "raca-manipulacao-esqueletica::skill",
  "raca-manipulacao-esqueletica::movement",

  // Escala pelo NÍVEL DO PARCEIRO da montaria (iniciante/veterano/mestre),
  // que não é valor derivado da ficha — Scaled não alcança companheiros.
  "catafractario::defense",

  // O +2 escala com ESPÍRITOS acumulados na cena (um recurso em jogo, não um
  // valor da ficha).
  "arcanista-agrilhoar-os-caidos::defense",
  // +5 de Defesa por 1 rodada, gastando ação — efeito de rodada.
  "bucaneiro-pirouette::defense",

  // O "+1 na Defesa" citado é o da MAGIA Escudo da Fé, não do poder — ele só
  // converte esse bônus em PV temporários.
  "clerigo-egide-da-fe::defense",

  // ── Ativo/reativo: gasta PM ao sofrer ou desferir um golpe ──
  "lutador-gingado-elusivo::defense",        // +5 por 2 PM contra UM efeito
  "paladino-escudo-sagrado::resistance",     // RD sustentada por 1 PM
  "paladino-investida-sagrada::movement",    // voo por 1 PM até o fim do turno

  // ── Bônus cumulativo de cena (não é valor de ficha) ─────────
  "guerreiro-resiliencia-marcial::resistance",
  "lutador-sequencia-defensiva::defense",

  // ── É a redução de dano do ALVO, não a sua ──────────────────
  "inventor-explorar-fraqueza::resistance",
  "paladino-luz-purificadora::resistance",

  // ── Terceiros ────────────────────────────────────────────────
  // Os 10 PV temporários e o +2 de Defesa vão para OUTRA criatura.
  "paladino-julgamento-protecao::defense",
  // "É mágica e ganha uma melhoria": melhoria de item vive no inventário, não
  // no contrato de grants — não há o que escopar com DEITY_WEAPON.
  "paladino-arma-juramentada::deity-weapon",
  // O deslocamento 9m é dos CAPANGAS invocados, não do ladino.
  "ladino-rei-do-crime::movement",
  "clerigo-missa-escudo-divino::defense",   // o +1 é dos participantes da missa

  // ── Modelado de propósito em outro lugar ─────────────────────
  // O +2 em Intimidação é da ORIGEM Capanga (a marca pode ser tatuagem OU
  // adereço, e o bônus tem de ser o mesmo nos dois caminhos). Ver origins.ts,
  // `capanga:marca`, e o teste em engine/powerEffects.test.ts.
  "tatuagem-de-gangue::skill",
]);
