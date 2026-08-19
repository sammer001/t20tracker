# Gaps de engine — Raças (T20 JDA)

> Contexto: as 17 raças do livro básico agora têm mecânica completa em
> [`src/lib/constants/raceGrants.ts`](../src/lib/constants/raceGrants.ts)
> (`RACE_GRANTS`), consumida ao vivo por `RaceSelection.tsx` e pelo pipeline
> de derivação (`character.ts`). O conteúdo de cada habilidade nomeada vive
> em [`src/lib/data/abilities.ts`](../src/lib/data/abilities.ts)
> (`ABILITY_DEFS`) — já existia, quase toda correta, mas **nunca estava
> conectada** a nenhuma raça exceto Anão (com um bug) e Dahllan. `tsc
> --noEmit` limpo, 298 testes passando, **e verificado ao vivo no navegador**
> (Docker/Supabase local voltaram a funcionar nesta sessão): Nome → Raça
> (Anão, badge de atributo certo, 3 traços exibidos) → Classe (Guerreiro) →
> Habilidades, sem erros de console.

Prioridade = impacto (personagem mecanicamente errado/raça inacessível) ×
custo de implementar.

---

## ✅ Corrigido nesta sessão

1. **Anão — bug de wiring que matava o bônus de ataque.** `ANAO_GRANTS`
   referenciava `abilityId: "Tradição de Heredrimm"` (nome com espaço/maiúscula);
   o catálogo real usa `"tradicao-heredrimm"` — o `+2 em ataques` nunca era
   aplicado. Corrigido, e a duplicação de `weaponCategory` inline removida
   (agora vem só da ability). Também faltava inteiramente **Conhecimento das
   Rochas** (+2 Percepção/Sobrevivência no subterrâneo) — adicionado como
   grant `conditional` (`when:"subterraneo"`, condição situacional já existe
   no motor).
2. **Osteon — faltava a penalidade de –1 Constituição** (só tinha o
   `attributeChoice` de +1×3, sem o "exceto Constituição, Constituição –1").
   Adicionado.
3. **Suraggel/Qareen/Golem estavam com dados fabricados.** Havia um módulo
   morto (`src/lib/data/races/*`, nunca importado por nada fora dele mesmo —
   confirmado e **removido**) com bônus de atributo errados, `spellId`
   inventados (`qareen-tatuagem-fogo`, que não existe em `constants/spells.ts`)
   e `damageType` fora do vocabulário canônico (`agua`/`ar`/`terra` em vez de
   `frio`/`trovao`/`acido`). Como esse módulo nunca esteve no caminho real do
   app, isso nunca quebrou nada em produção — mas também significa que
   Suraggel/Qareen/Golem **nunca tiveram mecânica de verdade** até agora.
4. **11 raças sem grant nenhum:** Humano, Elfo, Goblin, Lefou, Minotauro,
   Hynne, Kliren, Medusa, Sereia/Tritão, Sílfide, Trog. `ABILITY_DEFS` já
   tinha o conteúdo (bem feito, de sessão anterior) mas nenhuma raça
   referenciava — agora todas as 17 estão em `RACE_GRANTS`.
5. **Bug transversal: `query {entity:"power", category:["geral"]}`.**
   "Versátil" (Humano) e "Memória Póstuma" (Osteon) trocam uma perícia por
   "um poder geral" — a query usava a categoria `"geral"`, que **não existe**
   no vocabulário (`PowerCategory` é `combat|destiny|magic|tormenta|granted|class`)
   — a escolha sempre resolvia vazia. Corrigido para
   `["combat","destiny","magic","tormenta"]`.
6. **`Size`/`RACE_SIZE` tinham dois erros e faltava um tier.** Kliren estava
   listado como "Pequeno" (o livro não reduz o tamanho dele — Médio); Sílfide
   estava "Pequeno" quando o livro diz **Minúsculo**, tier que nem existia no
   tipo `Size` (só tinha Pequeno/Médio/Grande) — adicionado.
7. **`MovementMode` não tinha `"climb"`.** Espelunqueiro (Goblin) concede
   deslocamento de escalada — adicionado ao vocabulário.
8. **Hynne — Pequeno e Rechonchudo agora usa DES em Atletismo de verdade**,
   via o `attributeSwap` implementado na sessão de poderes (antes era só
   texto, com TODO explícito).
9. **Dahllan — Armadura de Alihanna não tinha o grant do próprio efeito**
   (`+2 Defesa`, descrito mas não concedido). Adicionado.
10. **`damageBonus` por grupo de arma faltando (Sereia/Tritão).** Mestre do
    Tridente citava `+2 dano com azagaias/lanças/tridentes` no livro, mas só
    tinha a recategorização via `weaponCategory` — adicionado o
    `damageBonus`, mesmo padrão do Arsenal das Profundezas (Oceano).

### Achados só possíveis testando ao vivo (Docker/Supabase voltaram nesta sessão)

11. **Bug crítico de UI: o assistente de criação travava no 1º passo para
    quem usa `prefers-reduced-motion`.** Clicar "Continuar" no Nome avançava
    o estado (`stepIndex`) e a trilha lateral (`CreationRail`) corretamente,
    mas o **conteúdo nunca trocava** — ficava preso na tela de Nome pra
    sempre, em qualquer passo. Causa: em `CharacterWizard.tsx`, o
    `AnimatePresence mode="wait"` só troca de filho depois que a animação de
    SAÍDA do anterior dispara `onAnimationComplete` — e com
    `prefers-reduced-motion: reduce` ativo (uma preferência real de
    acessibilidade do sistema operacional, não uma peculiaridade deste
    ambiente de teste) essa finalização nunca acontecia de forma confiável,
    travando o app inteiro logo na criação de personagem. Corrigido pulando
    o `AnimatePresence`/`motion.div` inteiramente quando `useReducedMotion()`
    é true — a troca de passo vira um `<div>` puro, instantânea (o
    comportamento correto pra quem pediu menos movimento, não só um
    workaround).
12. **`race.strBonus`/`dexBonus`/etc. no banco alimentavam o badge de
    atributos do picker de raça com números errados** (`BonusBadges`, lido
    de `RaceOption`/DB, não de `RACE_GRANTS`) — ex.: Anão mostrava `CAR -1`
    em vez de `DES -1`. Corrigi os 6 campos de bônus +
    `flexibleAttrCount`/`restrictedAttrs` das 16 linhas em `prisma/seed.ts`
    pra baterem com `RACE_GRANTS`, rodei `npx tsx prisma/seed.ts` contra o
    Postgres local (upsert por nome — seguro, não mexe nas ~900 linhas de
    lixo de teste que já existiam na tabela de raças) e confirmei
    visualmente que o badge do Anão corrigiu.

---

## 🔴 P0 — raça inacessível ou requer decisão de design

### 13/14. [RESOLVIDO] Suraggel ausente do banco + escolha Aggelus/Sulfure
**Decisão tomada**: opção 3 do item 14 (duas linhas separadas no `Race`).
`prisma/seed.ts` agora tem **"Suraggel Aggelus"** e **"Suraggel Sulfure"**
como raças distintas e selecionáveis — a linhagem deixa de ser uma escolha
em tempo de jogo (não é mais um `choice`/`grantBundle`) e passa a ser feita
ao escolher a raça em si, igual a qualquer outra.

`raceGrants.ts`: `SURAGGEL_GRANTS` (com o `choice` de linhagem) virou
`SURAGGEL_AGGELUS_GRANTS`/`SURAGGEL_SULFURE_GRANTS` (flat, sem choice),
registrados em `RACE_GRANTS` sob as chaves `"suraggel aggelus"`/`"suraggel
sulfure"` (= `classSlug(race.name)` das duas novas linhas).

Efeito colateral necessário: as listas `devotos.races` de 6 divindades em
`lib/data/divindades/` (Azgher, Kallyadranoch, Marah, Megalokk, Tenebra,
Thyatis) usavam os tokens soltos antigos `"aggelus"`/`"sulfure"`/`"suraggel"`
para elegibilidade de devoção — esses tokens nunca batiam com o slug real
(`classSlug(race.name)` = string completa com espaço) mesmo antes desta
correção, então a elegibilidade dessas 6 divindades para Suraggel **nunca
funcionou de fato**. Corrigido para `"suraggel aggelus"`/`"suraggel
sulfure"` (Tenebra ficou só com Sulfure — deusa das trevas combina com a
linhagem abissal, não a celestial). `ALL_KNOWN_RACES` (fallback genérico em
`pantheon.ts`) também atualizado.

**Pendente**: rodar `npm run db:seed` para as duas linhas existirem de
verdade no banco (não fazia parte deste pedido rodar automaticamente contra
o banco remoto configurado — ver confirmação pedida na conversa). O seed
usa `upsert` por `name`, então é seguro rodar mais de uma vez.

---

## 🟡 P1 — conteúdo/mecânica sem grant type

### 15. Descrições/`specialAbilities` do seed são fantasia genérica, não T20
Os **números** (bônus de atributo) já foram corrigidos nesta sessão (item
12). O que ainda está errado: `race.description` (parágrafo de flavor,
exibido de verdade em `RaceSelection.tsx`) e `race.specialAbilities` (não
lido por nenhuma UI — zero consumidores, confirmado) continuam texto
genérico de fantasia: Sílfide vira "descendente de espíritos do ar" com
"Voo 9m, não pode voar com armadura pesada"; Trog vira "descendente de
dragões sem asas" com "Sopro Elemental"/"Escamas Dracônicas" (nada disso é
T20). É reescrita de conteúdo em massa (16 parágrafos) — melhor como tarefa
própria; os números, que é o que o jogador usa pra decidir, já estão certos.

### 16. Classes do seed também são fantasia genérica (achado adjacente)
Testando o fluxo até "Classe" no navegador, a lista mostrou **Mago**,
**Monge** e **Patrulheiro** — nenhuma existe no T20 (o livro tem Arcanista,
não "Mago" separado; não tem Monge nem Patrulheiro; faltam Cavaleiro,
Bucaneiro, Nobre e Lutador). Mesmo padrão de conteúdo genérico do seed de
raças, confirmado nas classes também. **Fora do escopo desta sessão** (é
sobre raças) — mas já existe um plano de cutover de catálogo de classes não
executado em `docs/superpowers/plans/2026-06-10-cutover-catalogo-classe.md`
que deveria ser retomado antes ou junto de corrigir o seed de classes.

### 17. Imunidades (creatureType-based)
Golem/Osteon "imune a cansaço, metabólicos, veneno"; Medusa/Trog/Lefou
"criatura do tipo Monstro" sem nenhuma consequência mecânica automática do
tipo. Hoje modelado parcialmente com `resistance` de valor 999 (convenção
usada pra simular imunidade a veneno) — funciona para dano, não para
condições (cansaço, sangramento, doença não são "dano", não têm grant).
Mesmo gap do relatório de deuses (catálogo de condições/imunidades não
existe).

### 18. Regras de descanso especiais
Golem ("8h inerte para recarregar"), Osteon ("8h sob estrelas ou
subterrâneo, senão sofre fome") — sem grant type de regra de descanso
alternativa. O app ainda não tem sistema de descanso/tempo simulado, então
isso é baixa prioridade até esse sistema existir.

### 19. Armas naturais como opção de ataque
Minotauro (chifres), Trog (mordida) — a `AbilityDef` já registra a
descrição completa, mas não há grant type "arma natural" que a torne uma
opção real de ataque na ficha (mesmo gap do relatório de poderes, item
"Dentes Afiados" da Tormenta).

### 20. Condição "sem armadura ou roupas pesadas" (Trog)
Já modelada via `conditional when:"sem-armadura"` — funciona para "sem
armadura nenhuma", mas o livro diz "sem armadura OU roupas pesadas"; a
condição `sem-armadura` não distingue "roupas pesadas" de outros itens
vestidos. Nuance pequena, baixo impacto.

### 21. "Habilidade de outra raça" (Osteon — Memória Póstuma)
Um osteon pode escolher ser de outra raça humanoide e ganhar uma habilidade
dela. Isso exigiria a escolha dinâmica varrer `RACE_GRANTS` de todas as
raças — não modelado (`query` só cobre skill/item/power/spell hoje, não
"ability de outra raça").

---

## ⚠️ Achado à parte — não relacionado a raças

O `supabase db query` usado pra inspecionar o banco local acusou **RLS
(Row Level Security) desligado** em 7-8 tabelas públicas (`characters`,
`character_classes`, `character_inventory`, `classes`, `gods`, `items`,
`races`, `_prisma_migrations`), expostas por completo às chaves anon/
authenticated do Supabase. Não apliquei a SQL de remediação sugerida
(`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) porque ligar RLS sem
políticas de acesso quebra todo o acesso às tabelas — isso é uma decisão
sua, não algo pra eu decidir sozinho. Se quiser, eu monto as policies
junto com o `ENABLE ROW LEVEL SECURITY` antes de aplicar.

---

## Resumo do que ficou pronto vs. o que falta

| # | Item | Status |
|---|------|--------|
| Mecânica das 17 raças | Grants corretos, wired, testados | ✅ feito |
| Bug Anão (attackBonus morto) | Corrigido | ✅ feito |
| Bug Osteon (CON −1 faltando) | Corrigido | ✅ feito |
| Suraggel/Qareen/Golem (dados fabricados) | Substituídos por dados reais | ✅ feito |
| Bug `category:"geral"` | Corrigido (2 ocorrências) | ✅ feito |
| `Size`/`RACE_SIZE` (Kliren, Sílfide) | Corrigido + tier Minúsculo | ✅ feito |
| `MovementMode` sem "climb" | Adicionado | ✅ feito |
| Módulo morto `data/races/*` | Removido | ✅ feito |
| `damageBonus` por grupo (Sereia/Tritão) | Corrigido | ✅ feito |
| Bug do wizard travando em reduced-motion | Corrigido, verificado ao vivo | ✅ feito |
| Bônus de atributo errados no seed (badge do picker) | Corrigido + reseed local | ✅ feito |
| Verificação visual no navegador | Feita (Nome→Raça→Classe→Habilidades) | ✅ feito |
| Suraggel ausente do banco | Split em "Suraggel Aggelus"/"Suraggel Sulfure" no seed | ✅ feito (falta rodar `db:seed`) |
| Descrições/specialAbilities do seed são fantasia genérica | Reescrita de conteúdo (16 parágrafos) | 🟡 P1 |
| Classes do seed também são fantasia genérica | Fora do escopo — achado adjacente | 🟡 P1 |
| Imunidades por tipo de criatura | Sem grant type | 🟡 P1 |
| Regras de descanso alternativas | Sem grant type (depende de sistema de tempo) | 🟡 P1 |
| Armas naturais como ataque | Sem grant type | 🟡 P1 |
| RLS desligado em 7-8 tabelas | Decisão sua — SQL pronta, não apliquei | ⚠️ à parte |
