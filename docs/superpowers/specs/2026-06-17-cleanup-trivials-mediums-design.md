# Cleanup B+M — Triviais + Médios

**Data:** 2026-06-17  
**Escopo:** Achados 1–3, 5–6, 8–9 do ponytail-audit (triviais + médios). Alto risco (unificação de stat engines) fica para iteração futura.  
**Fora de escopo:** `app/dev/ui` (manter), unificação `computeCharacterStats` ↔ `deriveCharacter`.

---

## Rodada 1 — Triviais (1 commit)

**O que:**
- Remove `lru-cache` e `dotenv` de `dependencies`/`devDependencies` em `package.json`
- Deleta os quatro scripts mortos:
  - `scripts/migrate-categorical.mjs`
  - `scripts/migrate-colors.mjs`
  - `scripts/audit-inputs.ts`
  - `scripts/test-engine-additions.ts`

**Por quê:** `lru-cache` nunca foi importado. `dotenv` é duplicata — `dotenv-cli` já cobre o único uso (`db:test:setup`). Os scripts eram one-shots sem entrada no npm scripts.

**Risco:** Zero. Nenhum código de produção referencia esses artefatos.

---

## Rodada 2 — `fallbackCatalog` (1 commit)

**O que:**
- Deleta `src/lib/data/fallbackCatalog.ts`
- `src/app/personagens/criar/page.tsx`: remove import de `FALLBACK_RACES`/`FALLBACK_CLASSES`; trata ausência de dados com estado de loading/error nativo (o que a página já deveria fazer ao depender do DB)
- `src/lib/site/catalogCards.ts`: remove import de `FALLBACK_RACES`; ajusta lógica se necessário
- `src/lib/site/catalogCards.test.ts`: remove referência ao fallback

**Por quê:** O catálogo de fallback está desatualizado e não será mantido manualmente. Dessincronia com `prisma/seed.ts` é garantida. Melhor falhar explicitamente (DB inacessível → tela de erro) do que silenciosamente (dados velhos).

**Risco:** Baixo. Sem DB, a tela de criação passa a mostrar erro em vez de dados desatualizados — comportamento mais honesto.

---

## Rodada 3 — `engine/inventory.ts` (1 commit)

**O que:**
- Confirma ausência de importadores de produção (apenas `inventory.test.ts` importa o módulo)
- Deleta `src/lib/engine/inventory.ts`
- Deleta `src/lib/engine/inventory.test.ts`

**Por quê:** As quatro funções exportadas (`resolveGrantItemDef`, `grantedCreationItems`, `splitGrantedItems`, `effectiveInventory`) não têm importadores fora do próprio arquivo de teste. O módulo é código morto coberto por testes mortos.

**Risco:** Baixo. `tsc --noEmit` detecta qualquer importador esquecido antes do merge.

---

## Rodada 4 — `raceGrants` centralizado (1 commit)

**Decisão:** `constants/raceGrants.ts` é a fonte canônica de grants de raça. `data/races/` não expõe grants; `engine/sources.ts` perde o fallback.

**O que:**
- `src/lib/data/races/anao.ts`: remove import de `ANAO_GRANTS` de `constants/raceGrants`; o arquivo de raça passa a ser puramente descritivo (sem grants)
- `src/lib/data/races/index.ts`: remove qualquer re-export de grants
- `src/lib/engine/character.ts:351`: simplifica de  
  `getRaceGrants(args.race.name) ?? raceGrants(args.race)`  
  para  
  `getRaceGrants(args.race.name) ?? []`  
  (raça sem entry em `RACE_GRANTS` resulta em lista vazia, sem fallback opaco)
- `src/lib/engine/sources.ts`: remove função `raceGrants`; se for a única função restante no arquivo, deletar `sources.ts` e `sources.test.ts` já nesta rodada e pular Rodada 5

**Por quê:** Dois caminhos para o mesmo dado. Quando `raceGrants` em sources.ts diverge de `RACE_GRANTS` em constants, o comportamento é imprevisível. Um caminho, uma fonte.

**Risco:** Médio. Qualquer raça que dependia do path `sources.raceGrants` e não está em `RACE_GRANTS` passará a retornar `[]`. Cobrir com teste em `engine/character.test.ts` antes de deletar.

---

## Rodada 5 — `engine/sources.ts` inline (1 commit)

**O que:**
- Move as funções `classGrants`, `originGrants`, `creationItemGrants` para dentro de `engine/character.ts` (próximas de onde são chamadas)
- Migra os testes de `engine/sources.test.ts` para `engine/character.test.ts` (ou `engine/sources.test.ts` some se todos os casos já estiverem cobertos em `character.test.ts`)
- Deleta `src/lib/engine/sources.ts` e `src/lib/engine/sources.test.ts`
- Atualiza o único importador externo: `src/lib/data/classes/catalog-parity.test.ts` (importa `classGrants`)

**Por quê:** `sources.ts` tem um único importador de produção (`character.ts`). Arquivo com um caller é abstração sem razão — aumenta indirection sem clareza.

**Risco:** Baixo-médio. Mudança puramente estrutural; lógica não muda. `tsc` + suite existente cobrem.

---

## Ordem e dependências

```
Rodada 1 (triviais)   — independente, pode ir primeiro
Rodada 2 (fallback)   — independente
Rodada 3 (inventory)  — independente
Rodada 4 (raceGrants) — deve preceder Rodada 5 (remove raceGrants de sources.ts)
Rodada 5 (sources)    — depende da Rodada 4
```

## Critério de conclusão

- `npx tsc --noEmit` limpo após cada rodada
- `vitest run` verde após cada rodada
- Nenhum import órfão para arquivos deletados
