# Revisão de segurança e performance

Segue a limpeza de peso morto (`docs/ponytail-audit.md`). Escopo aqui:
vulnerabilidades exploráveis e oportunidades de performance/otimização.
Nada foi aplicado além do que está explicitamente marcado como "aplicado".

## Segurança

Rodei a skill `security-review` (dispatch de sub-agente dedicado, metodologia
de 3 fases: mapear o modelo de auth/RLS do projeto → comparar mudanças
recentes contra os padrões estabelecidos → caçar vulnerabilidade por
categoria) sobre as mudanças desta sessão, com foco em `src/app/api/**`,
`src/lib/entitlements.ts`, `src/lib/supabase/**` e `middleware.ts` — a
superfície onde o Prisma conecta com role que **bypassa RLS do Supabase**
(ou seja, cada rota de API é responsável por aplicar autorização na mão, sem
rede de segurança do banco).

**Resultado: nenhum achado com confiança ≥7/10.** Nenhuma vulnerabilidade
nova introduzida pelas mudanças desta sessão.

Pontos de atenção que já existiam e que o agente confirmou como
corretamente tratados (não são achados, é registro):
- `POST /api/characters` re-valida `entitledBooks()` e filtra `raceId`/
  `classId` por `supplementSource` antes de criar o personagem — o gap de
  "criar personagem com raça/classe de livro não comprado" que existia antes
  já está fechado.
- `GET /api/characters` escopa por `userId: user.id` — sem IDOR.
- `userId` do personagem criado vem da sessão autenticada do Supabase, nunca
  de input do client.
- Sem `dangerouslySetInnerHTML`, `eval`, ou segredo hardcoded em lugar
  nenhum do diff.

## Performance

Não existe skill dedicada a performance de Prisma/Postgres neste catálogo
(`high-perf-browser` é sobre carregamento no navegador, não se aplica aqui),
então essa parte foi uma revisão direta do schema + das queries reais.

### Alta prioridade

- **`Character.userId` sem índice.** `GET /api/characters` e a página
  `/personagens` filtram por `where: { userId: user.id }` — a query mais
  comum do app inteiro — e a coluna não tem `@@index`. Hoje passa
  despercebido porque a tabela é pequena; em produção isso vira table scan
  completo a cada carregamento da lista de personagens. Mesma lacuna em
  `CharacterInventory.characterId`/`itemId` e `CharacterClass.classId` — o
  `include` de `GET /api/characters` (`classes.class` + `inventory.item`)
  dispara consultas por esses FKs pra cada personagem retornado.
  [prisma/schema.prisma:149-213]

  Fix (migration, não risco nenhum, só acrescenta índice):
  ```prisma
  model Character {
    // ...
    @@index([userId])
  }
  model CharacterInventory {
    // ...
    @@index([characterId])
    @@index([itemId])
  }
  model CharacterClass {
    // ...
    @@index([classId]) // characterId já coberto pelo prefixo do @@unique
  }
  ```

### Baixa prioridade

- `prisma.character.findMany` em `src/app/personagens/page.tsx:21` e
  `src/app/api/characters/route.ts:40` não tem `take`/paginação — hoje
  inofensivo (poucos personagens por usuário), mas sem teto nenhum se algum
  dia existir importação em massa ou um usuário-mesa com muitos PCs.
- `useDerivedCharacter`/`useAllTrainedSkills` (`src/lib/engine/character.ts`)
  já usam `useMemo` + seletores de fatia do Zustand (não o state inteiro) —
  conferido, sem re-render desnecessário aqui. Não é achado, é confirmação
  de que o padrão certo já está em uso — não precisa mexer.

## Feito nesta rodada (não é análise, é aplicado)

- Removidas as 4 deps mortas do ponytail-audit: `headroom-ai`,
  `tailwind-merge`, `clsx`, `@dnd-kit/sortable`.
- Removidos `tormenta20-codebase.tar.gz` (estava commitado), `tsc_output.txt`
  e `CODE-REVIEW-uncommitted.md` da raiz.
- `npm install`, `tsc --noEmit` e a suíte de testes (400/400) confirmados
  limpos depois do corte.
