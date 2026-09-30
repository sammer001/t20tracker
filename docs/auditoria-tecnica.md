# Resumo Executivo da Auditoria

**Sistema:** `t20tracker` — aplicação Next.js 16 (App Router) para fichas de Tormenta20, com Supabase/Postgres, Prisma, Zustand e um motor de derivação de personagem próprio.
**Escala:** 333 arquivos TS/TSX, ~53k linhas fora de testes — das quais **22.106 são catálogo estático** (magias, poderes, itens, origens) e **30.931 são lógica e UI**. 12.244 linhas de teste, 1.498 casos.
**Data:** 2026-09-10 · **Branch auditada:** `claude/technical-audit-refactoring-x6q1xj`

## Veredito

Este **não** é um projeto em estado de *spaghetti code*. É um projeto com um núcleo de qualidade acima da média cercado por uma periferia que não acompanhou — o padrão clássico de um sistema que foi refatorado com competência **para dentro** e nunca teve a casca antiga removida.

O que está certo, e vale registrar antes das críticas, porque é o ativo a proteger:

- O **motor de grants** (`src/lib/engine/`) é um pipeline funcional puro, com fases explícitas e ordem justificada, despacho por *registry* tipado (`handlers/index.ts`), fusão monoidal de fontes (`mergeResolved`) e uma lei de homomorfismo verificada por teste (`grants.homomorphism.test.ts`). Isso é engenharia de nível sênior.
- A **cobertura de testes é real**: 1.495 casos passando, incluindo *property-based testing* com `fast-check`.
- Os **comentários explicam o "porquê"**, frequentemente narrando o bug que motivou a regra. É documentação executável de decisão, não ruído.
- A **segurança do perímetro é deliberada**: RLS no Supabase, gate de *entitlements* explicitamente compensando o `BYPASSRLS` do Prisma, `deleteMany` escopado ao dono para fechar a janela TOCTOU.

O que está errado, e por que importa:

| # | Achado | Severidade | Evidência |
|---|--------|-----------|-----------|
| 1 | **Dois motores de cálculo coexistem**, e o legado é regra de D&D 5e vestida de T20 — exibido na ficha | 🔴 Crítico | `useCharacterStats.ts` + `character-calculator.ts` vs. `engine/deriveCharacter` |
| 2 | **3 testes falhando** na branch, escondidos do `tsc` por `strict: false` | 🔴 Crítico | `wiredPowers.test.ts` referencia campo inexistente |
| 3 | **Dependência circular** `engine ↔ store`: o núcleo puro importa React e Zustand | 🟠 Alto | `engine/character.ts:70` |
| 4 | **`strict: false`** no TypeScript — custo de correção medido: **13 erros** | 🟠 Alto | `tsconfig.json:11` |
| 5 | **Persistência *fire-and-forget*** descarta falha: escolha de nível some sem aviso | 🟠 Alto | `PendingChoicesDrawer.tsx:224` |
| 6 | **God Object**: store única com 84 campos e 57 ações | 🟡 Médio | `character-store.ts` (1.214 linhas) |
| 7 | **Fórmula paralela dentro da store** recalcula PM ignorando grants | 🟡 Médio | `updateLevel` |
| 8 | **~49× de boilerplate idêntico** na camada de acesso a dados | 🟡 Médio | `lib/mesa/api.ts` |
| 9 | **Código morto chamando endpoint inexistente** — o README o documentava como fluxo principal | 🟡 Médio | `useInventoryActions` → `/api/characters/inventory/[itemId]` |
| 10 | **Rotas `/dev/*` sem gate** (1.445 linhas) servidas em produção | 🟡 Médio | `src/app/dev/` |
| 11 | **README nunca atualizado** desde o commit raiz — descreve uma prova de conceito, e sua seção de RLS instrui uma configuração insegura | 🟠 Alto | `README.md` (ver A.8) |

**A tese central da auditoria:** o débito técnico deste sistema não está distribuído — está **concentrado na fronteira entre o motor novo e o que ele deveria ter substituído**. A maior parte do valor está em ~10 correções cirúrgicas, não numa reescrita.

---

# 🏗️ Diagnóstico de Arquitetura

## A.1 — Duas fontes de verdade para o mesmo número (🔴 Crítico)

**O problema.** Existem dois motores de cálculo vivos e ambos alimentam a mesma tela:

```
Motor NOVO (correto)                    Motor LEGADO (incorreto)
src/lib/engine/*                        src/hooks/useCharacterStats.ts
  deriveCharacter()                       + src/lib/utils/character-calculator.ts
  → grants, stacking tipado,              → fórmulas fixas, sem grants,
    condicionais, breakdown,                sem tamanho, sem condicionais
    1.495 testes                          → ~0 testes
```

`CharacterSheetView.tsx:226-227` chama **os dois no mesmo corpo de função**:

```tsx
const stats   = useCharacterStats();     // legado
const derived = useDerivedCharacter();   // motor
```

E depois mistura as saídas na renderização:

| Linha | Valor exibido | Fonte |
|-------|---------------|-------|
| `:336` | PV máximo | motor (`engineMaxPv`), com fallback legado |
| `:337` | **PM máximo** | **legado** (`stats.maxMana`) — sem grants |
| `:316` | Bônus de proficiência | **legado** |
| `:926` | **"Ataque"** | **legado** (`stats.attackBonus`) |

**Por que é grave.** O motor legado não é uma simplificação do T20 — é **regra de D&D 5e**:

- `calculateMaxHp()`: *"Nível 1 = HD máximo. Níveis seguintes = média do HD + mod Con."* Isso é D&D 5e. Em T20, PV = PV inicial da classe + PV por nível × (nível−1) + Constituição — que é exatamente o que `engine/grants.maxPV()` faz.
- `calculateArmorClass()`: *"Armaduras leves: dex completo | médias: dex máx +2 | pesadas: sem dex — **Simplificado**"*. O teto de Destreza por categoria de armadura não existe em T20. O próprio comentário admite que a implementação não corresponde à regra declarada.
- `getProficiencyBonus()` / `attackBonus = proficiencyBonus + modifiers[primaryAttr]`: **T20 não tem bônus de proficiência.** A tabela `T20_LEVEL_TABLE` carrega a progressão 2/2/2/2/3/3/3/3/4… do D&D 5e e nomes de recursos que também são de D&D ("Ataque Extra", "Melhoria de Atributo", "Maestria").

Há ainda um **erro aritmético concreto**: `computeCharacterStats()` chama `calculateFinalAttributes()` (que soma o bônus racial à *pontuação*) e em seguida aplica `getModifier()` sobre o resultado. Mas `useCharacterStats` documenta a regra correta três linhas depois: *"em T20 o atributo É o modificador. Regra: bônus de raça soma ao modificador, não à pontuação"*. O bônus racial é somado à pontuação e depois **dividido por dois**. Um Anão com +2 CON recebe +1.

**Violação de princípio:** SSOT (*Single Source of Truth*) e SoC. A tela é a única coisa que sabe qual motor consultar para qual número, e essa decisão está espalhada por quatro linhas de JSX.

## A.2 — Dependência circular: o núcleo puro depende da UI (🟠 Alto)

```
src/lib/engine/character.ts:70
  └─ import { useCharacterStore } from "../../store/character-store"
                                          └─ import { maxPM }      from "../lib/engine/grants"
                                             import { clampPv }    from "../lib/engine/morte"
                                             import { ... }        from "../lib/engine/devotion"
```

`engine/character.ts` é o **único arquivo em `src/lib/` que importa React**. Ele contém, no mesmo módulo:

1. `deriveCharacter()` — função pura, 334 linhas, o coração do domínio;
2. `derivarDeFatias()` — adaptador puro;
3. `useDerivedCharacter()` — **hook React** que lê 10 fatias do Zustand;
4. `derivePoC()` — **demo hardcoded** de um Anão nível 3 que não é usada por nada em produção.

**Consequências reais:**
- O domínio não pode ser testado, portado ou executado no servidor sem arrastar React e Zustand.
- O ciclo é frágil por construção: se alguém tornar a inicialização da store dependente do motor, o ciclo vira um `undefined` em tempo de carga difícil de diagnosticar.
- A verificação de dependências por camada confirma que este é o **único** ponto de inversão relevante:

| Camada | Importa de |
|--------|-----------|
| `app` | lib(73) components(50) hooks(4) types(2) store(2) |
| `components` | lib(142) store(28) types(20) hooks(4) |
| `store` | lib(18) types(5) |
| **`lib`** | types(109) lib(17) **store(4)** ⚠️ **components(2)** ⚠️ |

Há duas inversões menores no mesmo espírito:
- `lib/site/catalogCards.ts:6` importa `RaceOption` de um **componente** (`CharacterSheet.tsx`) que apenas re-exporta o tipo de `lib/character/buildCharacter`. Correção: mudar o caminho do import.
- `types/grants.ts:16` importa `Predicate` de `lib/engine/conditions` — a camada de tipos depende da de implementação.

## A.3 — Store como God Object (🟡 Médio)

`src/store/character-store.ts`: **1.214 linhas, 84 campos de estado, 57 ações**, tudo numa interface `CharacterState` única e num único `create()`.

Domínios distintos e sem coesão entre si convivem no mesmo objeto:

| Domínio | Campos representativos |
|---------|------------------------|
| Rascunho de criação | `draftName`, `draftRaceId`, `draftClassId` |
| Atributos | `flexibleRacialBonuses` |
| Perícias | `classTrainedSkills`, `intTrainedSkills` |
| Inventário/equipamento | `creationInventory`, `equippedItems`, `vehicleStorage`, `mainHandGrip` |
| Economia | `tibares` |
| Magias | `knownSpells`, `bonusSpellsLimit`, `extraSpells` |
| Devoção | `devotion`, `currentPm` |
| Escolhas do motor | `resolvedChoices`, `classAbilitiesChoices` |
| Persistência | `isDirty`, `isSaving`, `isPersisted` |

**Sintomas de escalabilidade:** 28 componentes importam a store diretamente; não existe fachada nem *view-model* por tela. Um campo novo obriga a percorrer `hydrateFromDb` (22 atribuições manuais em sequência), `serializeCreationState`, `resolveCreationState` e as três funções que montam `FatiasDaFicha`.

**Atenuante honesto:** o acoplamento *interno* da store é baixo — apenas **2 chamadas** de `get()` cruzando ações. As fatias são independentes; o problema é de organização e de superfície, não de emaranhamento. Isso torna o fatiamento uma refatoração mecânica e segura.

## A.4 — DRY quebrado na montagem do contexto de derivação (🟡 Médio)

`derivarDeFatias(f: FatiasDaFicha)` recebe 11 fatias. **Três** funções montam esse objeto, cada uma numa camada diferente:

| Função | Arquivo | Contexto |
|--------|---------|----------|
| `useDerivedCharacter()` | `engine/character.ts:1035` | React render |
| `derivarDoEstadoAtual()` | `character/derivarDaStore.ts:13` | *event handler* |
| `derivarFichaSalva()` | `character/derivarFichaSalva.ts:26` | servidor |

As três listam as mesmas 11 fatias à mão. Adicionar uma décima segunda e esquecer uma delas produz **divergência silenciosa** entre o que a ficha mostra e o que o servidor grava em `max_hp`/`max_pm` — exatamente a classe de bug que `espelharVitais.ts` foi escrito para consertar.

## A.5 — Leitura que escreve: violação de CQS (🟡 Médio)

`carregarFichaVisivel()` (`lib/character/loadForView.ts`) é o carregador de uma página `force-dynamic`, e no meio dele:

```ts
const vitais = await sincronizarVitais(ficha, escolhas, creationState);  // → prisma.character.update()
```

Toda visualização de ficha dispara o motor completo e, potencialmente, um `UPDATE`. A intenção está bem documentada e é defensável (o espelho se reconcilia sozinho), mas o custo é: **GET com efeito colateral de escrita**, sem cache, sem idempotência garantida sob concorrência, e com a exceção engolida por um `catch {}` vazio — se a reconciliação falhar sistematicamente, ninguém fica sabendo.

## A.6 — Superfície de produção maior que o necessário (🟡 Médio)

`src/app/dev/` contém **10 rotas e 1.445 linhas** de *playgrounds* — e nenhuma tem gate de ambiente (`NODE_ENV`) nem `notFound()`. Elas são compiladas e servidas em produção. Duas delas importam páginas reais (`import MesaRoomPage from "@/app/mesas/[id]/page"`) e injetam contextos falsos, o que acopla o playground à estrutura interna da página real.

## A.7 — Modelo de dados dividido entre banco e código, sem fronteira declarada (🟡 Médio)

`Race`, `Class`, `Item` e `God` vivem no Postgres via Prisma. Magias, poderes, origens, habilidades de classe, itens de criação e o panteão vivem como **22.106 linhas de TypeScript** em `lib/data/` e `lib/constants/`. As duas metades se encontram por *string matching* (`classSlug(cls.name)`, `ORIGIN_BY_ID[id]`, `getClassDef(primaryClass.name)`).

Isso não é errado por si — catálogo versionado em código tem vantagens reais (tipagem, testes, revisão em PR). Mas a fronteira **não está declarada em lugar nenhum**, e o acoplamento por nome significa que renomear uma classe no banco quebra a resolução de grants silenciosamente, em tempo de execução.

## A.8 — README descreve um sistema que não existe mais (🟠 Alto)

> **Nota de leitura.** Esta seção descreve o estado **encontrado** (commit `ed24e23`). O `README.md` foi reescrito ainda nesta auditoria — ver "Ação tomada", ao fim da seção. O diagnóstico fica registrado porque a causa não foi resolvida pela reescrita.

**Medida objetiva.** O `README.md` foi tocado **uma única vez em toda a história do repositório: no commit raiz** (`3f6028a`, 2026-08-21). Desde então:

| | |
|---|---|
| Commits desde a última edição do README | **125** de 126 |
| Arquivos alterados nesse intervalo | **240** |
| Linhas alteradas | **+33.833 / −2.121** |

Não é um documento que envelheceu. É um documento que **nunca foi atualizado**.

### Estrutura declarada × estrutura real

Das 16 rotas e arquivos que o README enumera como a estrutura do projeto, **11 não existem**:

| Declarado no README | Situação |
|---|---|
| `app/characters/new/` · `app/characters/[id]/` | ❌ — as rotas hoje são `app/herois/criar` e `app/herois/[id]` (antes `app/personagens/…`, que redireciona) |
| `api/characters/inventory/[itemId]/` | ❌ — **rota inexistente** (é a que o código morto do achado 9 chama) |
| `api/races/` · `api/classes/` · `api/items/` | ❌ — nunca existiram como rotas |
| `AttributeCard.tsx` · `EquipmentSlot.tsx` · `InventoryList.tsx` · `HpTracker.tsx` | ❌ |
| `ui/Button.tsx` · `ui/Input.tsx` · `ui/Modal.tsx` | ❌ |
| `lib/supabase/prisma.ts` | ❌ — hoje é `lib/prisma.ts` |

E o inverso é pior: subsistemas inteiros construídos depois **não aparecem em lugar nenhum** do README.

| Subsistema ausente do README | Arquivos | Linhas |
|---|---|---|
| `lib/engine/` — **o motor de grants, o centro do projeto** | 24 | 4.114 |
| `app/mesas/` + `lib/mesa/` + `components/mesa/` — **todo o multijogador** | 39 | 6.772 |
| `lib/constants/` — metade do catálogo | 16 | 9.068 |
| `app/regras/`, `app/forja/`, `app/login/`, `app/conta/`, `components/site/` | 12 | 682 |

O README apresenta `lib/utils/character-calculator.ts` como *"Motor de cálculo (puro)"* — ou seja, aponta o leitor novo exatamente para o **motor legado com regra de D&D 5e** do achado A.1, e não menciona o motor real.

### O "Fluxo de Reatividade" documenta código morto

O diagrama central do README descreve este caminho:

```
useInventoryActions.equipItem()  →  useCharacterStore.updateInventory()  →  computeCharacterStats()
```

As três etapas estão erradas. `useInventoryActions` **não tem nenhum chamador** e faz `PATCH` numa rota que não existe; o fluxo real é `EquipmentSheet` (drag-and-drop com `@dnd-kit`) → `store.equipItem()` → `useDerivedCharacter()` → `deriveCharacter()`.

### O setup omite um passo obrigatório e a ordem correta

O README manda rodar `db:generate → db:push → db:seed`. Falta a **primeira** etapa: `supabase db reset`, que aplica as 21 migrations. E a ordem não é livre — as próprias migrations documentam por quê:

> *"created later by Prisma, **after these Supabase migrations run**"* — `harden_mesa_members.sql:21`

Quem seguir o README literalmente sobe um banco sem nenhuma tabela de mesa, sem funções e sem RLS.

### 🔒 A seção de RLS instrui uma configuração insegura

Esta parte deixou de ser débito de documentação e passou a ser risco. O README instrui:

```sql
-- README.md, seção "Row Level Security (Supabase)"
-- "Adicione no Supabase Dashboard → SQL Editor:"
CREATE POLICY "Users can CRUD their own characters"
ON characters FOR ALL
USING (auth.uid() = user_id);
```

Quatro problemas, em ordem crescente de gravidade:

1. **Manda configurar pelo Dashboard.** O projeto tem **21 migrations versionadas com 52 políticas**. Aplicar DDL pelo SQL Editor cria divergência entre o banco e o repositório, exatamente o que o versionamento existe para impedir.
2. **O SQL não funciona.** `user_id` é `text` (Prisma `String @map("user_id")`) e `auth.uid()` é `uuid`. A comparação não passa no Postgres. A versão real, em `prod-hardening.sql`, faz o cast explícito: `user_id = auth.uid()::text`.
3. **Falta `WITH CHECK`.** Numa política `FOR ALL`, sem `WITH CHECK` a cláusula `USING` governa apenas a leitura — inserir ou atualizar uma linha atribuída a **outro** usuário continua permitido. A versão real tem as duas cláusulas.
4. **A política que o README manda criar é a que a produção teve de remover.** Em `supabase/prod-hardening.sql`:

```sql
-- 2) Fix pre-existing permissive characters policy (USING true -> owner-only).
drop policy if exists "Users can CRUD their own characters" on public.characters;
create policy "characters_rw_own" on public.characters for all
  using (user_id = auth.uid()::text)
  with check (user_id = auth.uid()::text);
```

O nome é **idêntico** ao do README. Existiu em produção uma política com esse nome e `USING true` — permissiva, isto é, qualquer usuário autenticado lendo qualquer ficha — e foi preciso um script de *hardening* dedicado para derrubá-la. Até esta auditoria, o README seguia instruindo o próximo desenvolvedor a criar uma política com esse mesmo nome, na mesma tabela.

Além disso, a política de admin que o README sugere depende de `raw_user_meta_data->>'role' = 'admin'`, um mecanismo que **não existe** no projeto: a autorização de conteúdo é feita por `entitledBooks()` contra a tabela `user_entitlements`.

Por fim, a instrução contraria uma decisão de projeto explícita. `can_view_character.sql:9` registra:

> *"**No RLS policy is added on characters/character_classes/character_inventory**, so this opens no new PostgREST read surface."*

A autorização dessas tabelas é deliberadamente server-side. Seguir o README abre uma superfície de leitura no PostgREST que o desenho evita de propósito.

### Impacto

Um README é a primeira coisa que um desenvolvedor novo lê e a última que alguém revisa. Este envia o leitor para o motor errado, descreve um fluxo de dados que não existe, omite um passo obrigatório do setup e recomenda uma prática de segurança que a produção já teve de reverter. É o documento de maior alcance do repositório e o menos correto.

**Ação tomada nesta auditoria:** o `README.md` foi reescrito contra o estado verificado do código, no mesmo *branch*. O item permanece registrado aqui porque a causa — documentação de topo fora de qualquer verificação automatizada — não foi resolvida pela reescrita (ver 4.8).

---

# 🧹 Oportunidades de Clean Code

## C.1 — Fórmula paralela dentro da store (`updateLevel`) 🔴

Uma ação de store reimplementa aritmética de domínio que o motor já resolve — e o faz com dois *casts* para escapar do tipo:

**Antes** — `store/character-store.ts`, dentro de `updateLevel`:

```ts
if (state.currentPm !== null && primaryClass) {
  const attrMap: Record<AttributeKey, keyof Character> = {
    str: "baseStr", dex: "baseDex", con: "baseCon",
    int: "baseInt", wis: "baseWis", cha: "baseCha",
  };
  const pmAttr = primaryClass.primaryAttribute as AttributeKey;
  const pmAttrScore = (state.character as unknown as Record<string, number>)[attrMap[pmAttr]];
  const pmAttrBaseMod = Math.floor((pmAttrScore - 10) / 2);          // ← regra do modificador, de novo
  const pmAttrRaceBonus =
    ((state.character.race as unknown as Record<string, number>)[`${pmAttr}Bonus`] ?? 0) +
    state.flexibleRacialBonuses.filter((a) => a === pmAttr).length;  // ← bônus racial, de novo
  const pmClasses = state.character.classes.map((c) => ({
    pmPerLevel: c.class.manaPerLevel || c.class.initialMana,
    level: c.classLevel,
  }));
  const maxMana = maxPM(pmClasses, pmAttrBaseMod + pmAttrRaceBonus);
  state.currentPm = Math.max(0, Math.min(state.currentPm, maxMana));
}
```

Três problemas em vinte linhas: (1) `Math.floor((x-10)/2)` é `getModifier()`, que já existe; (2) o cálculo **ignora grants** — um poder que concede PM não entra, então o teto usado no *clamp* é menor que o real; (3) dois `as unknown as Record<string, number>` derrotam o compilador para fazer acesso por chave de string.

**Depois** — delegar ao motor, que é a única autoridade sobre o número:

```ts
// store/character-store.ts
updateLevel: (level) => {
  set((state) => {
    if (!state.character) return;
    const clamped = clamp(level, 1, 20);
    state.character.level = clamped;
    if (state.character.classes[0]) state.character.classes[0].classLevel = clamped;
    state.isDirty = true;
  });
  // O teto vem do motor, com grants e tudo. Mesma autoridade que a ficha lê.
  const derivado = derivarDoEstadoAtual();
  if (derivado) get().clampPmTo(derivado.maxPm);
},
```

Isso alinha `updateLevel` com o contrato que o próprio arquivo já declara três linhas acima: *"PV máximo NÃO é recalculado aqui: quem manda é o motor."* Hoje o PV obedece e o PM não.

## C.2 — Falha de persistência descartada silenciosamente 🔴

**Antes** — `PendingChoicesDrawer.tsx:224`:

```ts
if (isPersisted && characterId) {
  void persistResolvedChoices(          // ← `void` descarta o boolean de sucesso
    characterId,
    useCharacterStore.getState().resolvedChoices
  );
}
setSelectedIds([]);
setOpen(false);                          // ← fecha como se tivesse dado certo
```

E o helper transforma qualquer exceção em `false`:

```ts
// lib/character/persistChoices.ts
try {
  const res = await fetch(`/api/characters/${characterId}`, { method: "PATCH", /* … */ });
  return res.ok;
} catch {
  return false;                          // ← 401, 500, rede caída: tudo vira `false`
}
```

**O bug concreto:** o jogador escolhe o poder do nível 5, o drawer fecha, a ficha mostra o poder. O PATCH falhou. No próximo F5, `hydrateFromDb` sobrescreve `resolvedChoices` com a cópia do banco e o poder **desaparece** — que é literalmente o bug que o comentário acima dessa linha diz ter sido consertado.

**Depois** — o resultado precisa chegar à UI, e o erro precisa carregar informação:

```ts
// lib/character/persistChoices.ts — um helper, tipo de retorno honesto
type ResultadoDePersistencia =
  | { ok: true }
  | { ok: false; motivo: "rede" | "autenticacao" | "validacao" | "servidor"; status?: number };

async function patchCharacter(id: string, body: object): Promise<ResultadoDePersistencia> {
  let res: Response;
  try {
    res = await fetch(`/api/characters/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, motivo: "rede" };
  }
  if (res.ok) return { ok: true };
  if (res.status === 401) return { ok: false, motivo: "autenticacao", status: 401 };
  if (res.status === 400) return { ok: false, motivo: "validacao", status: 400 };
  return { ok: false, motivo: "servidor", status: res.status };
}

// As três funções públicas viram uma linha cada — e o duplicado de 3× some.
export const persistResolvedChoices = (id: string, resolvedChoices: Record<string, Grant[]>) =>
  patchCharacter(id, { resolvedChoices });
export const persistCreationState = (id: string, creationState: CreationStateBlob) =>
  patchCharacter(id, { creationState });
export const persistBaseAttributes = (id: string, attrs: BaseAttributesPatch) =>
  patchCharacter(id, attrs);
```

```tsx
// PendingChoicesDrawer.tsx — a UI espera e reage
async function confirm() {
  const grants = /* … */;
  resolveChoice(current!.choiceId, grants);
  if (isPersisted && characterId) {
    const r = await persistResolvedChoices(characterId, useCharacterStore.getState().resolvedChoices);
    if (!r.ok) {
      setErro(MENSAGEM[r.motivo]);   // a escolha continua na tela, com o aviso
      clearResolvedChoice(current!.choiceId);
      return;                        // e o drawer NÃO fecha
    }
  }
  fecharEResetar();
}
```

Ganho colateral: as três funções de `persistChoices.ts` eram cópias literais uma da outra (mesmo `try`, mesmo `fetch`, mesmo `catch { return false }`, variando só o corpo do JSON). Viram três *one-liners*.

## C.3 — 49× o mesmo preâmbulo na camada de dados 🟡

`src/lib/mesa/api.ts` tem 50 funções exportadas, **49 chamadas** a `createSupabaseBrowserClient()` e **48** repetições de `if (error) throw error;`:

**Antes:**

```ts
export async function listNotes(mesaId: string): Promise<Nota[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesa_notes")
    .select("id, mesa_id, author_id, title, body, created_at, updated_at")
    .eq("mesa_id", mesaId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Nota[];
}
// … × 50
```

**Depois** — um combinador absorve o preâmbulo e o tratamento de erro; a coluna vira constante nomeada (ela aparece 3× no arquivo, em `listNotes`, `createNote` e `updateNote`):

```ts
const COLUNAS_DA_NOTA = "id, mesa_id, author_id, title, body, created_at, updated_at";

/** Executa uma query no cliente do navegador e converte o erro do Supabase em exceção. */
async function query<T>(
  fn: (db: SupabaseClient) => PromiseLike<{ data: T | null; error: PostgrestError | null }>
): Promise<T | null> {
  const { data, error } = await fn(createSupabaseBrowserClient());
  if (error) throw new ErroDeMesa(error);   // erro tipado, com contexto
  return data;
}

export async function listNotes(mesaId: string): Promise<Nota[]> {
  const data = await query<Nota[]>((db) =>
    db.from("mesa_notes").select(COLUNAS_DA_NOTA).eq("mesa_id", mesaId)
      .order("updated_at", { ascending: false })
  );
  return data ?? [];
}
```

Cinquenta funções perdem duas linhas cada; o ponto onde erro do Supabase vira exceção da aplicação passa a ser **um**, e portanto instrumentável (log, telemetria, retry) sem tocar em 50 lugares.

## C.4 — Boilerplate e ausência de tratamento de erro nas rotas de API 🟡

As duas rotas de `characters` repetem, em cada *handler*:

```ts
const supabase = await createSupabaseServerClient();
const { data: { user } } = await supabase.auth.getUser();
if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
```

e declaram `CHARACTER_INCLUDE` **duas vezes**, literalmente idêntico, em arquivos diferentes — se alguém adicionar uma relação num e esquecer o outro, `GET /api/characters` e `PATCH /api/characters/[id]` passam a devolver formatos diferentes do mesmo recurso.

Além disso: **`await request.json()` não está protegido** em nenhuma das rotas. Um corpo malformado lança antes do `safeParse` e vira **500 com stack trace**, onde deveria ser **400**. Nenhuma chamada ao Prisma tem tratamento de erro — uma violação de constraint também sai como 500 não tratado.

**Depois** — um *wrapper* que resolve autenticação, parsing e erro de uma vez:

```ts
// lib/api/rota.ts
export function rotaAutenticada<T extends z.ZodTypeAny>(
  schema: T | null,
  handler: (ctx: { user: User; body: z.infer<T>; params: Record<string, string> }) => Promise<Response>
) {
  return async (request: NextRequest, ctx: { params: Promise<Record<string, string>> }) => {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let body: unknown = undefined;
    if (schema) {
      try { body = await request.json(); }
      catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }
      const parsed = schema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
      body = parsed.data;
    }

    try {
      return await handler({ user, body: body as z.infer<T>, params: await ctx.params });
    } catch (e) {
      console.error("[api]", request.method, request.nextUrl.pathname, e);
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  };
}

// app/api/characters/route.ts — o handler passa a conter só a regra de negócio
export const GET = rotaAutenticada(null, async ({ user }) =>
  NextResponse.json(
    await prisma.character.findMany({
      where: { userId: user.id },
      include: CHARACTER_INCLUDE,       // ← importado de lib/character/include.ts, um só
      orderBy: { createdAt: "desc" },
    })
  )
);
```

O schema de atributos (`baseStr`…`baseCha`, seis campos com os mesmos limites) também está duplicado entre `CreateCharacterSchema` e `UpdateCharacterSchema` e merece um `AtributosBaseSchema` compartilhado.

## C.5 — Predicado de "descrição é placeholder" replicado com três implementações 🟢

O mesmo conceito, cinco ocorrências, três semânticas diferentes:

| Local | Implementação |
|-------|---------------|
| `CharacterSheetView.tsx:203` | `t.startsWith("//") \|\| t.length === 0` |
| `CharacterSheetView.tsx:536` | `!desc.startsWith("//") && !desc.startsWith("TODO")` |
| `RaceSelection.tsx:26` | `!desc.startsWith("//") && !desc.startsWith("TODO")` |
| `DevotionSelection.tsx:110` | `power.description?.trim().startsWith("//")` |
| `DevotionSelection.tsx:319` | `text.trim().startsWith("//")` |

Duas versões aplicam `trim()`, três não. Duas reconhecem `TODO`, três não. Já divergiram.

**Depois** — uma função nomeada em `lib/constants/`, junto do catálogo que produz essas strings:

```ts
/** Descrição ainda não escrita: marcador de catálogo (`//` ou `TODO`), não texto de jogo. */
export function descricaoUtil(texto: string | undefined | null): string | null {
  const t = texto?.trim();
  if (!t || t.startsWith("//") || t.startsWith("TODO")) return null;
  return t;
}
```

## C.6 — `deriveCharacter()`: 334 linhas numa função 🟡

A função é **legível** — tem cinco fases marcadas por comentário (`BASE`, `ATRIBUTOS`, `CONDICIONAL`, `DERIVADA`, `EXIBIÇÃO`), a ordem é justificada e cada bloco é coerente. Mas 334 linhas e ~25 variáveis intermediárias vivas simultaneamente estão além do que se segura na cabeça, e o `return` final tem **32 campos**.

O caminho não é quebrar arbitrariamente: as fases **já são** as costuras naturais. Cada uma vira uma função com entrada e saída explícitas, e a fase seguinte passa a **não conseguir** ler o que a anterior não devolveu — a ordem deixa de ser convenção e vira tipo:

```ts
// engine/pipeline.ts
export function deriveCharacter(input: DeriveInput): DerivedCharacter {
  const base       = faseBase(input);                       // resolve grants, categoryCounts, maxCircle
  const atributos  = faseAtributos(input, base);            // finalAttributes, modifiers, penalidade Tormenta
  const carga      = faseCarga(input, atributos);           // maxLoad, currentLoad, overloaded
  const equipamento= faseEquipamento(input, base);          // armadura, escudo, proficiência, penalidades
  const condicional= faseCondicional(input, base, atributos, equipamento);
  const derivada   = faseDerivada(condicional, atributos, input.level);  // closeDeferred
  return faseExibicao(input, { base, atributos, carga, equipamento, condicional, derivada });
}
```

Benefício direto: hoje um teste de "sobrecarga reduz deslocamento" precisa montar um personagem inteiro. Depois, testa-se `faseCarga` isolada.

## C.7 — Componentes-monólito na camada de UI 🟡

| Componente | Linhas do corpo principal | Arquivo |
|-----------|---------------------------|---------|
| `SheetBody` | 308 | `CharacterSheetView.tsx` (1.362 no total) |
| `EquipmentSheet` | 264 | `EquipmentSheet.tsx` (997) |
| `FloatingRollDock` | 162 | `FloatingRollDock.tsx` (988) |

`SheetBody` acumula: 6 subscrições à store, 2 `useEffect` de sincronização de espelho, 2 `useState`, 1 `useMemo` com guarda interna (comentada como concessão às Rules of Hooks), montagem de 4 estruturas derivadas e ~230 linhas de JSX com cinco abas. É um componente que faz *data fetching*, sincronização de efeito colateral, transformação de dados e layout.

**Depois** — extrair a lógica para um *view-model* e deixar o componente com layout:

```tsx
// components/character-sheet/useSheetViewModel.ts
export function useSheetViewModel(readOnly: boolean) {
  const { character, derived, stats } = useFichaViva();
  useEspelhoDeVitais(derived, readOnly);              // os dois useEffect
  const situacionais = useBonusSituacionais(character, derived);
  const magiasParaRolar = useMagiasParaRolar(character, derived);
  return { character, derived, stats, situacionais, magiasParaRolar };
}

function SheetBody({ readOnly }: { readOnly: boolean }) {
  const vm = useSheetViewModel(readOnly);
  if (!vm.character) return null;
  return (
    <SheetLayout header={<SheetHeader vm={vm} readOnly={readOnly} />}>
      <SheetTabsContent vm={vm} readOnly={readOnly} />
    </SheetLayout>
  );
}
```

## C.8 — `strict: false` no TypeScript 🟠

`tsconfig.json:11` desliga `strictNullChecks`, `noImplicitAny` e o resto. O efeito colateral está documentado **dentro do código de produção**, em `app/api/characters/route.ts`:

> *"`name` and `raceId` are pulled out explicitly: **with strictNullChecks off, Zod infers every output field as optional**, but Prisma requires these scalars to be present."*

Ou seja: a flag desligada está gerando **workarounds** que existem só para compensá-la.

**O custo de ligar foi medido nesta auditoria: 13 erros.**

```
src/app/mesas/[id]/page.tsx(79,62)          'minhaLinha' is possibly 'undefined'
src/components/mesa/BauCard.tsx(204,44)     'number | null' não atribuível a 'number'
src/components/mesa/VenderPanel.tsx(81,50)  'valor' is possibly 'null'
src/lib/character/derivarFichaSalva.test.ts (4×)   'derivado' is possibly 'null'
src/lib/constants/spellIndex.test.ts(23,9)  Grant[] | undefined
src/lib/engine/wiredPowers.test.ts (3×)     'defenseBonus' não existe em ResolvedGrants
src/lib/mesa/mesaNoServidor.test.ts (2×)    possibly 'null'
```

Três desses erros são de produção (`page.tsx`, `BauCard.tsx`, `VenderPanel.tsx`) e cada um é um `undefined`/`null` real chegando a um cálculo. Este é, disparado, o **melhor retorno por esforço de toda a auditoria**.

## C.9 — Três testes falhando, invisíveis para o `tsc` 🔴

```
Test Files  1 failed | 85 passed (86)
     Tests  3 failed | 1495 passed (1498)
```

```
FAIL src/lib/engine/wiredPowers.test.ts > Bloqueio Divino (Paladino): +5 Defesa só empunhando escudo
AssertionError: expected undefined to be +0
  200| expect(r.defenseBonus).toBe(0);
```

`ResolvedGrants.defenseBonus` **não existe mais** — o campo foi absorvido pelo modelo de `modifiers` tipados (a mudança está narrada em `deriveCharacter`: *"a Defesa colapsava os baldes tipados de CADA fonte antes de somar…"*). Três asserções ficaram para trás apontando para um campo morto, e `expect(undefined).toBe(0)` falha em vez de acusar erro de tipo.

Com `strict: true`, isto seria um erro de compilação em vez de três testes vermelhos. Os dois achados são o mesmo achado.

**Consequência de processo:** `npm run check` (`tsc --noEmit && vitest run`) está **vermelho na branch**. Uma suíte que se sabe vermelha para de ser um sinal — é a mesma lógica que `vitest.config.ts` aplica, com todo acerto, aos testes de integração.

---

# 🍝 Desemaranhando o *Spaghetti Code*

Vale ser preciso: **não há emaranhado de fluxo de controle** neste código. Não encontrei *callback hell*, aninhamento profundo, `switch` gigantes com efeito colateral, nem fluxo difícil de rastrear. O motor usa *registry* tipado; a store usa Immer; a UI é declarativa. A densidade de ramificação por linha é baixa até nos maiores arquivos.

O que existe é **acoplamento estrutural** — pontos onde duas coisas que deveriam ser independentes estão amarradas. É esse o alvo.

## S.1 — Quebrar o ciclo `engine ↔ store` com **Ports & Adapters**

**Hoje:**
```
engine/character.ts ──(importa useCharacterStore)──▶ store/character-store.ts
        ▲                                                     │
        └──────────(importa maxPM, clampPv, devotion)──────────┘
```

**Padrão a aplicar:** *Dependency Inversion* / *Hexagonal*. O motor define o **contrato de entrada** (`FatiasDaFicha` já é exatamente isso — a porta) e não sabe quem o preenche. Quem conhece o Zustand é um adaptador, na camada de fora.

```
src/lib/engine/          ← NÚCLEO PURO. Zero React, zero Zustand.
  character.ts             deriveCharacter(), derivarDeFatias(), tipo FatiasDaFicha
  …

src/lib/character/       ← ADAPTADORES. Sabem de onde vem o estado.
  fatiasDaStore.ts         montarFatias(s: CharacterState): FatiasDaFicha   ← ÚNICO montador
  derivarDaStore.ts        derivarDoEstadoAtual()   → montarFatias(store.getState())
  derivarFichaSalva.ts     derivarFichaSalva(...)   → montarFatias(fatiasDoBanco(...))

src/hooks/               ← ADAPTADOR REACT.
  useDerivedCharacter.ts   move de engine/character.ts para cá
```

Isso resolve **três achados de uma vez**: fecha o ciclo (A.2), elimina as três cópias da montagem de fatias (A.4) e tira o React de `lib/` — o motor passa a rodar em qualquer contexto, inclusive num *worker* ou num script de validação de conteúdo.

Passos, em ordem, cada um verde antes do próximo:

1. Mover `useDerivedCharacter()` de `engine/character.ts` para `hooks/useDerivedCharacter.ts` (recorta e cola; o import de React sai de `lib/`).
2. Deletar `derivePoC()` — demo sem consumidor em produção; se tiver valor, vira *fixture* de teste.
3. Criar `montarFatias(state)` em `lib/character/fatiasDaStore.ts`; reescrever as três funções de derivação para chamá-la.
4. Corrigir `lib/site/catalogCards.ts:6` para importar `RaceOption` de `lib/character/buildCharacter`.
5. Adicionar teste de arquitetura que falha se `src/lib/engine/**` importar de `store`, `components`, `app` ou `react`:

```ts
// tests/arquitetura.test.ts — a regra deixa de depender de disciplina
it("o motor não conhece React nem a store", async () => {
  const arquivos = await glob("src/lib/engine/**/*.ts", { ignore: "**/*.test.ts" });
  for (const f of arquivos) {
    const src = await readFile(f, "utf8");
    expect(src, f).not.toMatch(/from ["'](react|.*\/store\/|.*\/components\/)/);
  }
});
```

## S.2 — Aposentar o motor legado: **Strangler Fig**

O motor legado não deve ser deletado de uma vez — deve ser **estrangulado**, campo por campo, cada passo verificável.

```
                  hoje                              alvo
    ┌──────────────────────────┐        ┌──────────────────────────┐
    │     CharacterSheetView   │        │     CharacterSheetView   │
    └───────┬──────────┬───────┘        └────────────┬─────────────┘
            │          │                             │
   useCharacterStats  useDerivedCharacter    useDerivedCharacter
            │          │                             │
   character-calculator│                             │
      (regra D&D 5e)   └─── engine/ ─────────────────┘
```

Ordem sugerida (do mais perigoso para o mais inócuo):

| Passo | Valor migrado | De → Para | Observação |
|---|---|---|---|
| 1 | `maxPm` | `stats.maxMana` → `derived.maxPm` | Já existe e considera grants. **Corrige número errado hoje.** |
| 2 | `attackBonus` | `stats.attackBonus` → decisão de produto | Não existe em T20. Ou remove o card "Ataque", ou define a regra correta e implementa como grant. |
| 3 | `proficiencyBonus` | `stats.proficiencyBonus` (LevelBadge) | Mesma decisão do passo 2. |
| 4 | `calculatedMaxHp` | fallback em `:336` → `derived.maxPv` | Só é usado enquanto `derived` é null; com guarda de carregamento, o fallback some. |
| 5 | `modifiers` | fallback em `:385-386` → `derived` | Idem. |
| 6 | — | **deletar** `hooks/useCharacterStats.ts` e `lib/utils/character-calculator.ts` | ~250 linhas de regra errada saem do repositório. |

**Trave o passo 6 com um teste de caracterização** escrito *antes* de mexer: um punhado de personagens representativos (Anão guerreiro nv1, Elfo arcanista nv5 com poderes de PM, humano com bônus flexíveis) com os valores corretos **conferidos contra o livro** — não contra o código atual, que é justamente o que está sob suspeita.

Fora do caminho crítico, no mesmo passo: **deletar `useInventoryActions`**. Não tem nenhum chamador e o `persistEquipChange` interno faz `PATCH /api/characters/inventory/[itemId]` — **rota que não existe** (`src/app/api/` contém apenas `characters`, `characters/[id]` e `mesas/[id]/iniciativa`). O README **documentava** essa função como o fluxo de reatividade principal do sistema — foi o que a manteve viva apesar de não ter chamadores. O diagrama já foi corrigido para o fluxo real (drag-and-drop → `equipItem` da store → `deriveCharacter`); ver A.8.

## S.3 — Fatiar a store: **Slice Pattern**

Zustand suporta composição de fatias nativamente. O baixo acoplamento interno medido (2 chamadas `get()` cruzadas) torna isto uma refatoração mecânica, com a API pública **inalterada** — nenhum dos 28 componentes consumidores muda.

```ts
// store/slices/inventarioSlice.ts
export interface InventarioSlice {
  creationInventory: CreationItem[];
  equippedItems: Partial<Record<EquipSlot, CreationItem>>;
  vehicleStorage: Record<string, CreationItem[]>;
  mainHandGrip: WeaponGrip;
  equipItem: (item: CreationItem, slot: EquipSlot) => void;
  unequipItem: (slot: EquipSlot) => void;
  // …
}
export const criarInventarioSlice: StateCreator<CharacterState, [["zustand/immer", never]], [], InventarioSlice> =
  (set, get) => ({ /* … movido sem alteração de corpo … */ });

// store/character-store.ts — passa de 1.214 para ~60 linhas
export const useCharacterStore = create<CharacterState>()(
  immer((...a) => ({
    ...criarRascunhoSlice(...a),
    ...criarAtributosSlice(...a),
    ...criarPericiasSlice(...a),
    ...criarInventarioSlice(...a),
    ...criarMagiasSlice(...a),
    ...criarDevocaoSlice(...a),
    ...criarEscolhasSlice(...a),
    ...criarPersistenciaSlice(...a),
  }))
);
```

`hydrateFromDb` — hoje 22 atribuições manuais em sequência — vira a composição dos `hidratar()` de cada fatia, e a fatia nova que alguém adicionar amanhã não pode ser esquecida sem quebrar o tipo.

## S.4 — Unificar os dois `switch` paralelos de pré-requisitos: **Strategy / Registry**

`lib/utils/prerequisites.ts` tem **dois `switch` sobre o mesmo discriminante**, a ~130 linhas de distância: `checkPrerequisite()` (avalia) e `describePrerequisite()` (descreve). Adicionar uma variante de `Prerequisite` exige lembrar de **dois** lugares — *shotgun surgery*. O `never` exaustivo protege, mas só depois que alguém escreve o `case`.

O próprio repositório já resolveu este problema, melhor, em `engine/handlers/types.ts`:

> *"O tipo mapeado é a exaustividade: uma variante nova de Grant sem entrada aqui não compila. É mais forte que o `never` do switch, que só reclamava depois de alguém escrever um `case`."*

**Depois** — a mesma solução, aplicada ao mesmo tipo de problema:

```ts
interface RegraDePrerequisito<T extends Prerequisite["type"]> {
  cumpre(req: Extract<Prerequisite, { type: T }>, ctx: ValidatorContext): boolean;
  descreve(req: Extract<Prerequisite, { type: T }>): string;
}
type RegistroDePrerequisitos = { [T in Prerequisite["type"]]: RegraDePrerequisito<T> };

const REGRAS: RegistroDePrerequisitos = {
  attribute: {
    cumpre: (r, c) => {
      const v = c.finalAttributes[r.attr] ?? 0;
      return v >= r.min && (r.max === undefined || v <= r.max);
    },
    descreve: (r) => r.max !== undefined
      ? `${ATTRIBUTE_LABELS[r.attr]} ${r.max} ou menor`
      : `${ATTRIBUTE_LABELS[r.attr]} ${r.min}+`,
  },
  skill: {
    cumpre: (r, c) => c.trainedSkills.includes(r.skillId),
    descreve: (r) => `treinado em ${r.skillId}`,
  },
  // … as 13 variantes, cada uma com as duas metades LADO A LADO
};

const regra = <T extends Prerequisite["type"]>(t: T) => REGRAS[t] as RegraDePrerequisito<T>;
export const checkPrerequisite  = (r: Prerequisite, c: ValidatorContext) => regra(r.type).cumpre(r as never, c);
export const describePrerequisite = (r: Prerequisite) => regra(r.type).descreve(r as never);
```

Uma variante nova sem entrada **não compila**, e as duas metades da mesma regra passam a viver a três linhas uma da outra.

## S.5 — Um combinador para a camada de dados: **Repository / Higher-Order Function**

Já detalhado em **C.3** e **C.4**. O padrão é o mesmo dos dois lados da rede:

- **Cliente** (`lib/mesa/api.ts`): `query()` absorve `createSupabaseBrowserClient()` + `if (error) throw error` — 49 e 48 repetições respectivamente.
- **Servidor** (`app/api/**/route.ts`): `rotaAutenticada()` absorve autenticação, `request.json()` protegido, validação Zod e o `try/catch` que hoje **não existe** em nenhuma rota.

Com um ponto único de conversão erro→exceção, instrumentação (log estruturado, telemetria, *retry* com *backoff*) passa a ser uma mudança de uma função, não de cinquenta.

## S.6 — Fechar as rotas `/dev/*`

Elas importam páginas de produção e injetam contexto falso — acoplamento do *playground* ao interior da página real, na direção errada. Duas saídas, ambas aceitáveis:

```tsx
// opção A — gate por ambiente, em cada page.tsx de /dev
import { notFound } from "next/navigation";
if (process.env.NODE_ENV === "production") notFound();
```

```js
// opção B — excluir do build (next.config.js), mantendo as rotas fora do bundle
```

E extrair os *fixtures* (`RosterRow` falso, `MesaSala` falsa) para `tests/fixtures/`, de onde tanto os playgrounds quanto os testes possam consumi-los.

## S.7 — Declarar a fronteira banco ↔ catálogo em código

O casamento por *string matching* (`classSlug(cls.name)`, `getClassDef(name)`, `ORIGIN_BY_ID[id]`) é frágil e falha em tempo de execução. Os scripts `check:content`, `check:trained-skills` e `check:poderes` já existem em `package.json` e cobrem parte disso — **mas não rodam em CI**.

Mínimo viável, alto retorno: um teste que carrega os catálogos de código e verifica que todo `classSlug` referenciado por `CLASS_SPELL_TRADITIONS`, `CLASS_ABILITIES` e `sourceClasses` resolve para uma classe existente. É a mesma ideia do teste de arquitetura de S.1 — transformar uma convenção em algo que falha sozinho.

---

# 📋 Plano de Ação (Roadmap de Refatoração)

Ordenado por **retorno sobre esforço**. Cada fase termina com `npm run check` verde.

## 🔥 Fase 0 — Estancar (1–2 dias · alto impacto, baixo esforço)

> **Objetivo:** a suíte volta a ser um sinal confiável e os números errados param de ser exibidos.

| # | Ação | Arquivos | Esforço |
|---|------|----------|---------|
| 0.1 | ✅ Corrigir as **3 asserções mortas** (`r.defenseBonus`) para ler o modelo de `modifiers` atual | `engine/wiredPowers.test.ts` | feito |
| 0.2 | ✅ Ligar **`"strict": true`** e corrigir os erros | `tsconfig.json` + 6 arquivos | feito |
| 0.3 | ✅ Trocar `stats.maxMana` por `derived.maxPm` na faixa de vitais | `CharacterSheetView.tsx` | feito |
| 0.4 | ✅ Fazer `confirm()` **aguardar** `persistResolvedChoices` e reverter/avisar no erro | `PendingChoicesDrawer.tsx` | feito |
| 0.5 | ✅ **Deletar** `useInventoryActions` + `persistEquipChange` (endpoint inexistente, zero chamadores) | `hooks/useCharacterStats.ts` | feito |
| 0.6 | ✅ Gate de ambiente nas rotas `/dev/*` | `app/dev/layout.tsx` | feito |
| 0.7 | ✅ Pôr o ESLint para funcionar e adicionar CI | `eslint.config.mjs`, `.github/` | feito |
| 0.8 | ✅ **Feito nesta auditoria:** reescrever o `README.md` — em especial remover a seção de RLS, que instrui a criar a política permissiva que `prod-hardening.sql` teve de derrubar | `README.md` | — |

**Critério de saída:** `npm run check` verde; CI bloqueando merge; nenhum número de PM vindo do motor legado.

### Resultado medido da Fase 0

| | Antes | Depois |
|---|---|---|
| `npm run check` | ❌ 3 testes + 3 erros de tipo | ✅ **1498/1498, tsc limpo** |
| `tsconfig.strict` | `false` | **`true`**, zero erros |
| `npm run lint` | ❌ script quebrado, nunca analisou uma linha | ✅ roda (54 achados registrados) |
| Rotas `/dev/*` em produção | 10 servidas | **404**, verificado em build real |
| CI | inexistente | `check` bloqueia · `lint` reporta |

**Correção de premissa no item 0.7.** A auditoria supôs que faltava só um
arquivo de configuração. Errado: a *toolchain* estava quebrada em dois pontos
independentes, e nenhum deles aparece sem tentar executar.

1. **`npm run lint` era `next lint`, comando removido no Next 16.** O script
   falhava com `Invalid project directory provided, no such directory: ./lint` —
   isto é, nunca analisou uma linha deste repositório.
2. **`eslint@8` e `eslint-config-next@16` são incompatíveis.** O config do Next
   16 já é *flat config* e exige ESLint 9; sob o ESLint 8 a carga estoura em
   `Converting circular structure to JSON`, antes de qualquer regra rodar. Um
   `.eslintrc.json` não resolveria — foi a primeira coisa que tentei.

O conserto foi ESLint 9 + `eslint.config.mjs` importando `eslint-config-next`
direto (sem `FlatCompat`, que também falha: o config não é legado), e o script
`lint` apontando para `eslint .`.

**A primeira execução do lint achou 54 problemas — 36 erros.** É dívida real e
não cabia na mesma leva que ligou a ferramenta:

| Regra | Nº | Natureza |
|---|---|---|
| `react-hooks/set-state-in-effect` | 19 | `setState` dentro de `useEffect`, em 15 arquivos |
| `@typescript-eslint/no-unused-vars` | 13 | avisos, limpeza trivial |
| `react/no-unescaped-entities` | 6 | aspas e apóstrofos crus no JSX |
| `@next/next/no-html-link-for-pages` | 4 | `<a href>` onde devia ser `<Link>` |
| `react-hooks/purity` | 4 | **os 4 `Math.random()` do `FloatingRollDock`** |
| `@typescript-eslint/no-explicit-any` | 3 | |
| outros | 5 | |

Os 4 de `react-hooks/purity` são exatamente os quatro `d20 = 1 + Math.floor(Math.random() * 20)`
das linhas 341, 509, 727 e 854 do `FloatingRollDock` — a mesma duplicação que
**S.5** já apontava por outro caminho. Duas ferramentas independentes chegando
ao mesmo lugar é sinal de que o lugar importa.

Por isso o job de lint na CI entra com `continue-on-error: true`: o número fica
visível a cada PR sem tornar a CI um vermelho que ninguém lê — a mesma disciplina
que `vitest.config.ts` já aplica aos testes de integração. Fechar isso é o item
**4.9**.

#### Triagem dos 36 (feita — não repetir)

Os 36 foram examinados um a um. **Nenhum é bug demonstrável**, o que confirma a
prioridade baixa; mas a contagem bruta engana, e o alvo real é menor do que 36:

| Categoria | Nº | Veredito |
|---|---|---|
| Padrão legítimo que a regra não distingue | ~10 | **Falso positivo** |
| Smell real, sem bug observável | ~9 | Dívida de design |
| Duplicação já apontada em **S.5** | 4 | ✅ **corrigido** |
| Cosmético | 6 | Ruído |
| Dívida de tipo contida (`any` no AdminPanel) | 3 | Baixo risco |
| Otimização perdida, defensável | 4 | Quase não-problema |

**Falsos positivos.** `ThemeToggle:13` e `DetailPopover:77` são o padrão
`mounted` de hidratação SSR — não se pode ler `document` durante o render, então
o efeito É a forma correta. `DetailPopover:83` mede o painel antes da pintura
para ele não vazar da janela. Os seis das páginas de mesa
(`notas`, `loja`, `loot`, `iniciativa`, `MesaSalaProvider`, `char-sheet-new`)
são *fetch on mount*. A regra não tem como distinguir isso de estado derivado.

**Smells reais.** Dois merecem decisão explícita:

- `configuracoes/page.tsx:54,57` — sincroniza props→state por efeito. O
  comentário no código argumenta que não pisa no que o mestre digita *"porque a
  tela só recarrega depois de salvar"*: é uma invariante de FLUXO sustentando
  uma invariante de ESTADO. Verdade hoje, frágil amanhã.
- `StartingEquipment.tsx:58,61,64` — três efeitos definindo o valor default de
  um `<select>`. Deviam ser computados no render (`simple || simpleWeapons[0]`);
  do jeito atual custam um passe de render extra e podem piscar select vazio.

Os 19 `set-state-in-effect`, no conjunto, apontam para uma questão de
arquitetura — como esta aplicação carrega dados — que é o item **3.3**
(extrair view-models). Corrigi-los um a um antes disso é tratar sintoma.

**Ruído.** Os 6 `react/no-unescaped-entities` são aspas `"` em texto JSX
(`Clique em "+ Novo"`), que renderizam perfeitamente. Os 4
`@next/next/no-html-link-for-pages` são navegação DEPOIS de salvar ficha ou
trocar senha, onde o reload completo é discutivelmente desejável porque
revalida a sessão.

**O que foi corrigido (4 de 4).** Os `react-hooks/purity` eram os quatro
`1 + Math.floor(Math.random() * 20)` inline no `FloatingRollDock`. Não eram bug
— as funções só rodam em `onClick` —, mas a triagem revelou por que o
`SkillsRollPanel` NÃO era acusado: ele já tinha o helper `rollD20()` extraído
para escopo de módulo. Cinco cópias do mesmo RNG em dois arquivos, com a casa
canônica (`lib/dice.ts`) já existindo e o comentário dela dizendo *"dois RNGs
para a mesma coisa é como eles divergem"*. `rollD20()` foi para `lib/dice.ts`,
com teste que verifica que 1 e 20 saem de verdade — um off-by-one numa das
pontas passaria num teste de faixa e quebraria crítico e falha crítica.

Duas ferramentas independentes (a auditoria em **S.5** e o linter) chegaram ao
mesmo lugar. Restam **32 erros**.

## ⚙️ Fase 1 — Inverter as dependências (3–5 dias · alto impacto, médio esforço)

> **Objetivo:** o motor volta a ser um núcleo puro, e a montagem do seu contexto passa a existir num lugar só.

| # | Ação | Padrão |
|---|------|--------|
| 1.1 | ✅ Mover `useDerivedCharacter()` para `hooks/useDerivedCharacter.ts` | Ports & Adapters |
| 1.2 | ✅ `derivePoC()` convertido em *fixture* de `character.test.ts` | — |
| 1.3 | ✅ Criar `montarFatias()` e reescrever as **3** funções de derivação para usá-la | DRY / Factory |
| 1.4 | ✅ Corrigir `catalogCards.ts:6` (importar tipo de `lib/`, não de `components/`) | — |
| 1.5 | ✅ `engine/arquitetura.test.ts` proibindo `engine/**` de importar React/store/components/app | Fitness Function |
| 1.6 | ✅ Extrair `CHARACTER_INCLUDE` para `lib/character/include.ts` | DRY |

**Critério de saída:** `grep -r "from \"react\"" src/lib/` retorna vazio; o teste de arquitetura passa; `derivarDeFatias` tem um único montador.

### Resultado medido da Fase 1

| | Antes | Depois |
|---|---|---|
| `src/lib/**` importando React | 1 (`engine/character.ts`) | **0** |
| Ciclo `engine ↔ store` | existe | **fechado**, travado por teste |
| Montadores de `FatiasDaFicha` | 3 listas de campos à mão | **1** (`montarFatias`) |
| `lib/` importando `components/` | 1 | **0** |
| `CHARACTER_INCLUDE` | 2 cópias literais | **1** |
| Suíte | 1499 | **1504** (+5 de arquitetura) |

**O teste de arquitetura foi escrito ANTES da correção e falhou**, nomeando
`engine/character.ts` nas duas regras violadas — que é o que prova que ele
detecta, e não apenas decora.

**A peça que tornou 1.3 barato já existia.** `CreationStateSource` é satisfeito
tanto pelo estado vivo da store (`selectCreationSource`) quanto pela ficha salva
(`resolveCreationState`): os dois lados já falavam a mesma língua, e ninguém
tinha escrito a função que aproveita isso. O argumento também já estava no
repositório — `snapshotCreationState` diz, em `character-store.ts`, que fica em
cima de `selectCreationSource` *"de propósito: duas listas de campos
concorrentes acabariam divergindo"*. A persistência adotara o contrato único; a
derivação, não.

**Uma armadilha encontrada no caminho.** A primeira versão do hook assinava as
fatias uma a uma e lia o estado com `getState()` dentro do `useMemo`. Funciona,
é mais curto — e o `exhaustive-deps` acusou, com razão: as dependências ficam
invisíveis para a análise do React, e o memo passa a depender de uma
coincidência entre a lista escrita à mão e o que a função realmente lê. Era a
mesma divergência de duas listas que a fase veio eliminar, reintroduzida dentro
do hook. A versão final usa `useCharacterStore(selectCreationSource, shallow)`,
sem lista nenhuma.

## 🧱 Fase 2 — Estrangular o motor legado (1–2 semanas · alto impacto, alto esforço)

> **Objetivo:** existe **um** motor. ~250 linhas de regra de D&D 5e saem do repositório.

| # | Ação |
|---|------|
| 2.1 | ✅ **Antes de tudo:** teste de caracterização com personagens de referência, valores conferidos **contra o livro** |
| 2.2 | ✅ Decisão de produto sobre `attackBonus` / `proficiencyBonus`: remover os cards, ou definir a regra T20 e implementar como grant |
| 2.3 | ✅ Migrar os fallbacks restantes (`calculatedMaxHp`, `modifiers`, `speed`) para o motor, com guarda de carregamento |
| 2.4 | ✅ **Deletar** `hooks/useCharacterStats.ts` e `lib/utils/character-calculator.ts` (preservando `getModifier`, que o motor usa) |
| 2.5 | ✅ Revisar `T20_LEVEL_TABLE`: remover `proficiencyBonus` e os nomes de recursos de D&D |
| 2.6 | ✅ Reconferir o `README.md` (reescrito na Fase 0) depois que o motor legado sair — a seção "Débito técnico conhecido" deixa de valer |

**Critério de saída:** `grep -r "useCharacterStats" src/` retorna vazio; todo número na ficha vem de `deriveCharacter`.

**Atingido.** Todo número da ficha vem do motor; o `grep` só encontra comentários históricos (que explicam o que foi removido e por quê). A PV/PM por nível foi conferida contra a transcrição do livro no Drive, e 21 casos calculados à mão estão em `engine/caracterizacao.test.ts`. O item 2.6 fechou junto com o 4.8: a seção de débito do README foi reescrita e o README passou a ser verificado por teste.

## 🪚 Fase 3 — Decompor (1–2 semanas · médio impacto, médio esforço)

> **Objetivo:** nenhuma unidade excede o que cabe na cabeça de um revisor.

| # | Ação | Padrão |
|---|------|--------|
| 3.1 | ✅ Fatiar a store por domínio (API pública inalterada) | Slice Pattern |
| 3.2 | ✅ Quebrar `deriveCharacter()` nas fases que ela já documenta | Pipeline |
| 3.3 | ✅ Extrair `useSheetViewModel` de `SheetBody` | Container/Presentational |
| 3.4 | ✅ Unificar os dois `switch` de `prerequisites.ts` num registry tipado | Strategy/Registry |
| 3.5 | ✅ Combinadores em `lib/mesa/api.ts` (49 preâmbulos → 1) | Higher-Order Function |
| 3.6 | ✅ `rotaAutenticada()` nas rotas, com `request.json()` protegido e `try/catch` | Decorator |

**Critério de saída:** nenhum arquivo de lógica acima de ~400 linhas; nenhuma função acima de ~80.

### Resultado medido da Fase 3

| | Antes | Depois |
|---|---|---|
| `character-store.ts` | 1.206 linhas | **623** + 7 fatias por domínio |
| `deriveCharacter()` | 316 linhas | **236**, com 5 fases nomeadas e testáveis |
| `CharacterSheetView.tsx` | 1.370 linhas | **1.200** (+ view-model e formatadores próprios) |
| `prerequisites.ts` | 2 `switch` paralelos | 1 registry com exaustividade por tipo |
| `lib/mesa/api.ts` | 49 preâmbulos, 48 `if (error)` | 3 combinadores |
| Rotas sem `try/catch` | 100% | **0%** |
| Suíte | 1.507 | **1.538** |

**O critério de saída não foi integralmente atingido**, e vale dizer: dois
arquivos seguem acima de 400 linhas — `CharacterSheetView.tsx` (1.200, quase
todo JSX de cinco abas) e `character-store.ts` (623, o núcleo de ciclo de vida
que não faz sentido fatiar mais). São de LAYOUT e de COMPOSIÇÃO, não de lógica
emaranhada, que era o alvo.

**Três verificações que mudaram o resultado**, e que registro porque a lição
não é sobre o código:

- **3.5** — `api.ts` não tem teste e tem 15 consumidores. Extraí as 50 cadeias
  de query ANTES da transformação, e comparei depois: idênticas. A primeira
  tentativa de regex atravessou fronteiras de função e subiu os erros de 9 para
  18; foi descartada.
- **3.6** — os oito testes do envelope acharam um bug MEU: o bloco de erro lia
  `request.nextUrl.pathname` direto, e com `nextUrl` ausente o próprio tratador
  de erro lançava. Um handler de erro não pode ter caminho de falha.
- **3.1** — a API pública foi verificada, não assumida: os 70 seletores que os
  28 consumidores usam, extraídos antes e depois, comparados. Idênticos.

**O que o corte da store revelou** merece registro para quem vier depois: as
fatias NÃO são módulos independentes. O Zustand mantém um objeto de estado só,
e ações de um domínio legitimamente escrevem em outro — trocar de origem
devolve itens à mochila, a devoção empurra o símbolo sagrado. Isso é próprio do
domínio, não acidente. Em vez de fingir isolamento, a costura ficou explícita:
`reinject` e `chaveDeGrant` têm módulos próprios, nomeados como o que são.

## 🧹 Fase 4 — Higiene contínua (baixo impacto, baixo esforço · encaixar entre features)

| # | Ação |
|---|------|
| 4.1 | ✅ `descricaoUtil()` única — eram **8** ocorrências com **4** semânticas, não 5 com 3 |
| 4.2 | ✅ `camposDeAtributosBase()` compartilhado entre `CreateCharacterSchema` e `UpdateCharacterSchema` |
| 4.3 | ✅ `registrarFalha()` nos catches que engoliam erro (4 no servidor, 16 no cliente); 8 seguem silenciosos, cada um com o motivo |
| 4.4 | ✅ Zero `as unknown as` em `src/store` — cada cast escondia uma fórmula paralela ao motor, e elas saíram junto |
| 4.5 | ✅ `check:content` e `check:poderes` bloqueantes no CI; `check:trained-skills` fica fora (é consulta ao banco de produção, não verificação de código) |
| 4.6 | ✅ `types/` é folha — `Predicate` e `Size` moraram para lá; teste de arquitetura impede a volta |
| 4.7 | ✅ Avaliado: a reconciliação **fica** na leitura, mas vira plano puro + escrita *compare-and-set* (havia *lost update* real) |
| 4.9 | ✅ Lint com **0 erros e 0 avisos**, job bloqueante; nenhuma regra afrouxada |
| 4.8 | ✅ `src/readme.test.ts`: caminhos, árvore de `src/` e scripts `npm run` citados no README precisam existir |

### Resultado medido da Fase 4

| | Antes | Depois |
|---|---|---|
| `npm run lint` | 32 erros, 16 avisos, não bloqueante | **0 / 0, bloqueante** |
| Jobs de CI bloqueantes | 1 (tsc + testes) | **3** (tsc + testes · catálogo · eslint) |
| `as unknown as` em `src/store` | 5 | **0** |
| Fórmulas de regra fora do motor, na store | 2 (PM máximo, orçamento de INT) | **0** |
| `catch` que descartava o erro | 28 | **8**, todos justificados no código |
| README verificado por teste | não | **sim** (3 verificações, conferidas por mutação) |
| Suíte | 1.538 | **1.573** |

**Sobre o 4.7, a decisão.** A auditoria sugeria tirar `sincronizarVitais` da
leitura. Avaliado, **fica**: o espelho `max_hp`/`max_pm` envelhece sem que
ninguém edite a ficha (basta um deploy mudar uma regra, como a fórmula de PV
mudou na Fase 2), e a única passagem garantida de toda ficha pelo servidor é
alguém abri-la. Um *job* ou uma rota de salvar deixaria fichas paradas
mentindo na sala. O que tornava a escrita na leitura perigosa foi corrigido:
a decisão virou função pura e testada (`planejarReconciliacao`), a falha é
registrada, e a escrita é *compare-and-set*. Esse último ponto não era só
estilo: a reconciliação regravava o PV que tinha LIDO, então um dano aplicado
pelo mestre entre a leitura e a escrita era desfeito.

**Achados colaterais** (a higiene expôs bugs que nenhum item pedia):

- **Prévia de atributo cortava o bônus de raça pela metade**
  (`AttributeGenerator`). O bônus é da escala do T20, mas era somado ao score
  e convertido depois: Anão com Con 0 aparecia +1 em vez de +2. A ficha sempre
  mostrou o número certo; só a tela onde o jogador decide os pontos mentia.
  Achado dirigindo o assistente no navegador durante o smoke do 4.9.
- **`PendingChoicesDrawer` calculava a mensagem de falha ao salvar e nunca a
  mostrava.** Descuido meu na Fase 0 (commit `78696db`), achado pelo aviso de
  variável sem uso.
- **Store recusava o que a tela oferecia:** o orçamento de perícias por INT
  da store ignorava grants, então um poder de +1 INT abria a vaga na tela e o
  clique não fazia nada (4.4).
- **Um `expect(...).toBeDefined` sem parênteses** num teste de integração
  não afirmava nada (4.9).
- **`check:content` estava vermelho havia tempo** por falsos positivos do
  detector ("TODOS os" em caixa alta; `"//"` dentro de string tomado como
  comentário), e **`check:trained-skills` saía com código 0 quando o banco
  não respondia** (4.5).
- **Aviso de hidratação em toda página com o tema escuro**, porque o script
  inline muda o `<html>` antes do React. Corrigido com `suppressHydrationWarning`.

**Em aberto**, registrado e não corrigido (fora do escopo da fase):

- ~~**O painel admin não funciona.**~~ ✅ Removido depois da fase, por
  decisão do dono do projeto. `AdminPanel` chamava `/api/races`,
  `/api/classes` e `/api/items`, que nunca existiram, e a lista nunca era
  carregada; além disso `/admin` não tinha proteção nenhuma (fora de
  `PROTECTED_PREFIXES`, e o projeto não tem papel de administrador). O
  catálogo segue mantido pelo seed e pelos arquivos em código; um admin
  futuro volta desenhado do zero, com autorização desde o início.
- ~~**`/mesas` e `JoinMesaForm` mostram lista vazia quando o carregamento
  falha.**~~ ✅ Resolvido depois da fase: `/mesas` distingue falha de lista
  vazia (mesas, com "Tentar de novo"; personagens da aba Entrar, inclusive
  resposta HTTP de erro). `JoinMesaForm` e `CreateMesaForm` não eram usados
  por ninguém e foram removidos.
- ~~**Os dois arquivos grandes da Fase 3.**~~ ✅ Resolvido depois da fase:
  `CharacterSheetView.tsx` 1.189 → **182** (uma parte da ficha por arquivo em
  `character-sheet/sheet/`, texto renderizado das cinco abas conferido
  idêntico antes e depois); `character-store.ts` 611 → **275** (os 34 campos
  redeclarados das fatias saíram, as três cópias do reset viraram uma, e duas
  fatias novas — `rascunho`, `vitais`; API de 80 chaves conferida idêntica).
  Na sequência, os três componentes de tela que restavam, pelo mesmo método
  (corte por script com conservação de linhas conferida + texto renderizado
  comparado antes/depois): `EquipmentSheet.tsx` 997 → **282**
  (`equipamento/`), `FloatingRollDock.tsx` 988 → **193** (`rolagem/`; e uma
  cópia de `formatModifier` removida), `AttributeGenerator.tsx` 828 →
  **278** (`atributos/`). Fica `engine/character.ts` (1.167), que é o
  pipeline do motor fase por fase — partir mais espalharia a ordem.
- ~~**Verificar se `supabase/prod-hardening.sql` foi aplicado em produção.**~~
  ✅ Conferido em 2026-09-29, só com consultas de leitura no banco de
  produção (projeto `pwbjkwvujfcrwwnmuhwr`):
  - RLS ligado nas 7 tabelas (`races`, `classes`, `items`, `gods`,
    `character_classes`, `character_inventory`, `characters`);
  - `characters` tem **só** `characters_rw_own` (`user_id = auth.uid()`); a
    política permissiva antiga não existe mais;
  - `races`/`classes` com as políticas de entitlement, `items`/`gods` com
    `catalog_read`; as duas tabelas de junção sem política (fechadas ao
    PostgREST, de propósito — o servidor acessa via Prisma);
  - as 7 funções de mesa sem EXECUTE para `anon`, com EXECUTE para
    `authenticated`; `handle_new_user` sem EXECUTE para ninguém;
    `search_path` fixado;
  - as três migrações registradas no histórico (`harden_*`, `revoke_anon_*`,
    9 de junho de 2026).

  O que o *security advisor* do Supabase ainda aponta, avaliado:
  - *RLS sem política* nas duas tabelas de junção — intencional (acima);
  - *23 funções SECURITY DEFINER executáveis por `authenticated`* — são as
    RPCs do multijogador, que o app chama; o design depende de cada uma
    checar permissão por dentro (coberto por `tests/integration/
    mesas.security.test.ts`), não é brecha em si;
  - *proteção contra senha vazada desligada* (Auth → checagem no
    HaveIBeenPwned) — configuração do painel, vale ligar;
  - fora do script, `gen_invite_code()` segue executável por `anon`. É
    `SECURITY INVOKER` e só devolve um código aleatório: risco desprezível,
    mas um `revoke` deixaria a superfície mais limpa.

---

## ⏱️ Tempo de carregamento (medido depois da fase 4)

Medido em build de produção local (`next build` + `next start`), com Postgres
real, o seed do catálogo, uma ficha de nível 8 criada pela própria API e um
Supabase simulado com ~60 ms por chamada. Perfil de celular do Lighthouse
(CPU 4×, 1,6 Mbps, 150 ms). O site em produção não é alcançável do ambiente
de teste, então os números servem para COMPARAR, não como tempo absoluto.

**A refatoração não mudou o carregamento** — atual e pré-auditoria empatam em
todas as páginas (±5%, ruído), e o JavaScript baixado é o mesmo.

**O gargalo** era a primeira visita à ficha e à criação no celular (4,4 s e
5,3 s até o conteúdo), por ~580 KB de JavaScript: o motor roda no navegador e
leva o catálogo inteiro (~234 KB comprimidos, ~47% texto descritivo). Na
visita seguinte tudo vem do cache (~0,9 s) — o custo é da primeira visita por
aparelho, a cada deploy.

**O que foi feito** (pré-carregar, em vez de reestruturar o catálogo):

| Caminho (celular, 1ª visita) | Antes | Depois |
|---|---|---|
| Lista → toque na ficha | 2,9 s | **1,1 s** |
| Lista vazia → criar personagem | 3,4 s | **0,6 s** |

- Os links para a ficha usam `prefetch`. Os DADOS pré-carregados podem ter
  minutos de idade, o que numa mesa ao vivo é perigoso (dano do mestre
  sumindo, e sobrescrito se o jogador mexesse no PV). Por isso o servidor
  carimba `carregadoEm` e a ficha, ao abrir com dado velho, busca o atual e
  reidrata (`lib/character/frescor.ts`). Conferido: com o PV alterado no banco
  enquanto o jogador olhava a lista, a ficha abre com o antigo e troca para o
  atual ~0,3 s depois; o banco mantém o valor do mestre.
- O assistente de criação vem por `dynamic(..., { ssr: false })`, que o
  `prefetch` não alcança. `precarregarAssistente()` baixa o mesmo pedaço de
  JS quando criar é o próximo passo provável (lista vazia, jogador sem ficha
  na mesa) — não na home, onde seria banda gasta à toa.
- O bundler gera uma cópia do motor+catálogo POR ROTA (~270 KB comprimidos
  cada). Pré-carregar ficha e criação juntas dividia a banda do celular e
  nenhuma chegava a tempo, então a lista com personagens só pré-carrega as
  fichas.

**Não feito, registrado:** separar o texto descritivo do catálogo (~100 KB a
menos, ~0,5–0,8 s na primeira visita inclusive abrindo direto). Exige mexer
nos arquivos do catálogo e em ~25 pontos da interface; fica para quando os
números de produção (Vercel Speed Insights) disserem que vale.

## Resumo dos indicadores

| Indicador | Hoje | Meta pós-roadmap |
|-----------|------|------------------|
| `npm run check` | ~~❌ 3 testes + 3 erros de tipo~~ → ✅ **1573/1573**, em CI | ✅ verde, em CI |
| `tsconfig.strict` | ~~`false`~~ → **`true`** | `true` |
| `npm run lint` | ~~script quebrado~~ → ~~32 erros triados~~ → ✅ **0 erros, bloqueante** | 0 erros, bloqueante |
| Cópias da rolagem de d20 | ~~5, em 2 arquivos~~ → **1**, em `lib/dice.ts` | 1 |
| Motores de cálculo | ~~2 (um com regra errada)~~ → ✅ **1** | 1 |
| Ciclos entre camadas | ~~1 (`engine ↔ store`)~~ → ✅ **0**, verificado por teste (motor e `types/`) | 0, verificado por teste |
| Maior arquivo de lógica | ~~1.362~~ → nenhum componente acima de **~600**; resta `engine/character.ts` 1.167 (o pipeline, por decisão) | < 400 — ⚠️ exceto o pipeline do motor |
| Maior função | `deriveCharacter`: ~~334~~ → **236**, em 5 fases nomeadas | < 80 — ❌ não atingido |
| Montadores de `FatiasDaFicha` | ~~3~~ → ✅ **1** (`montarFatias`) | 1 |
| Preâmbulo repetido em `mesa/api.ts` | ~~49×~~ → ✅ **3 combinadores** | 1× |
| Rotas de API sem `try/catch` | ~~100%~~ → ✅ **0%** (`rotaAutenticada`) | 0% |
| Linhas de regra de D&D 5e em produção | ~~~250~~ → ✅ **0** | 0 |
| Caminhos citados no README que não existem | ~~11 de 16~~ → ✅ **0**, verificado por teste | 0, verificado por teste |
| Commits desde a última atualização do README | 125 | — |

---

## Nota de encerramento

A qualidade do motor de grants — pipeline puro, *registry* tipado, fusão monoidal, lei de homomorfismo verificada, 1.495 testes — mostra que a capacidade técnica para executar este roadmap **já existe no projeto**. Quatro dos padrões recomendados aqui (Registry tipado, Pipeline com fases, exaustividade por tipo mapeado, fonte única de regra) não são importados de fora: são **padrões que este repositório já aplica**, em `engine/handlers/` e `engine/grants.ts`, e que só precisam alcançar a periferia.

O risco real não é o débito atual — é ele continuar sendo pago em juros. Cada mês que os dois motores coexistem é mais um lugar de onde alguém copia a fórmula errada.
