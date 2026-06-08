# Fatia 1 — Auth + Fundação Multiplayer (Mesas)

**Data:** 2026-06-08
**Status:** Aprovado (design) — pronto para virar plano de implementação
**Autor:** Brainstorming colaborativo (usuário + Claude)

---

## Contexto e motivação

O app (Tormenta20, Next.js 16 + Prisma + Supabase) tem a criação de personagem
praticamente completa e é, hoje, essencialmente **single-player**: cada personagem
pertence a um usuário, e o acesso segue a regra simples "você só toca nas suas
próprias linhas".

O próximo épico do roadmap é a **camada de mestre / multiplayer** (mesa de jogo,
combate, distribuição de espólio em tempo real). O objetivo final declarado —
distribuição de loot pós-combate com pedidos, rolagem e troca em tempo real — é a
**ponta** desse épico. Ele depende de uma fundação que ainda não existe:

- **Auth** está presente apenas como andaime: a rota `src/app/api/characters/route.ts`
  verifica `getUser()`, mas **não há fluxo de login** (sem página de login, sem
  `middleware.ts`, sem client de browser, sem callback). Na prática, não há como um
  usuário logar.
- **Não existe conceito de "mesa"** (mestre + jogadores reunidos).
- **Não há infraestrutura de tempo real** (Realtime do Supabase não está ligado).

Esta Fatia 1 entrega a **menor fatia vertical multiplayer de ponta a ponta** que
prova a fundação: **login real → criar/entrar numa mesa → ver o roster e a presença
em tempo real**. É deliberadamente o pedaço de maior risco/incerteza, atacado cedo,
enquanto o modelo de dados ainda é livre para mudar.

### Por que auth/fundação antes de Level up e anotações de sessão

Decisão de priorização registrada durante o brainstorming:

- **Auth/fundação** bloqueia todo o épico multiplayer e é o maior risco/incerteza →
  atacar primeiro.
- **Level up** é importante (completa o ciclo de vida do personagem), mas é domínio
  conhecido e **não** bloqueia a fundação. Além disso, mexe fundo no Grant engine,
  cujo *cutover do legado ainda está pendente* — beneficia-se de esperar o engine
  assentar. Fica para depois.
- **Anotações de sessão** pertencem conceitualmente ao **domínio da mesa**, não do
  personagem (apesar de `characters.notes` já existir). Serão desenhadas como parte
  do domínio da mesa, mais tarde.

---

## Decisões travadas

| # | Decisão | Escolha | Observação |
|---|---------|---------|------------|
| 1 | Método de login | **Magic link** | Auth é uma superfície trocável no Supabase (todos os métodos geram o mesmo `auth.users.id`). Discord OAuth e email+senha entram depois de forma **aditiva**, sem refactor. |
| 2 | Entrar numa mesa | **Código de convite curto** (ex.: `X7K2Q9`) | "Link de convite" depois é só embrulhar o mesmo código numa URL. |
| 3 | Modelo de permissão | **RLS-first** | Regras no banco; Realtime respeita RLS. Pivotamos para **híbrido** (RLS + checagens de app) mais tarde, de forma aditiva. |
| 4 | Escopo da Fatia 1 | **1b — lobby + "traz teu personagem"** | Estabelece o vínculo personagem↔assento, que é a espinha de combate/espólio. |
| 5 | Identidade no roster | **Tabela `profiles`** | Padrão Supabase; evita vazar email; reutilizável depois (presença, menções). |

---

## Escopo

### ✅ Dentro da Fatia 1
- Login por **magic link** + UI mínima de auth (página de login, callback, logout).
- `middleware.ts` (raiz): renovação de sessão + proteção de rotas.
- Tabelas `mesas`, `mesa_members`, `profiles` com **RLS**.
- **Criar** mesa (vira mestre) → recebe código de convite.
- **Entrar** numa mesa via código, escolhendo um personagem (**uma vez**; membership persistente).
- **Roster** persistente: quem está na mesa + papel + personagem (nome/classe/nível).
- **Presença em tempo real**: quem está online agora (valida o Realtime ponta a ponta).
- Mestre pode **arquivar/reabrir** a mesa (`status`).

### ❌ Fora da Fatia 1 (fatias futuras)
- Combate, drop/distribuição/rolagem/troca de espólio (objetivo final — vem por último).
- Discord OAuth / email+senha (aditivo).
- Anotações de sessão (domínio da mesa).
- Compartilhar a **ficha completa** entre membros (só info básica no roster).
- *Realtime Authorization* (RLS em `realtime.messages`) — endurecimento futuro.
- Testes de componente / E2E.

---

## Seção A — Modelo de dados

Duas tabelas novas + uma de perfis. Convivem com o schema atual **sem alterá-lo**.

```
auth.users (Supabase)                 characters (já existe, Prisma → text)
   │  id: uuid                            │  id: text
   │                                      │  user_id: text   (uid armazenado como text)
   ▼                                      ▼
mesas                                  mesa_members
  id          uuid  PK                  id           uuid  PK
  name        text  NOT NULL            mesa_id      uuid  → mesas.id  (ON DELETE CASCADE)
  mestre_id   uuid  → auth.users        user_id      uuid  → auth.users
  invite_code text  UNIQUE              role         text  ('mestre' | 'jogador')
  status      text  ('active'|'archived')  character_id text? → characters.id   ← 1b
              DEFAULT 'active'           joined_at    timestamptz
  created_at  timestamptz               UNIQUE (mesa_id, user_id)

profiles
  user_id      uuid  PK  → auth.users
  display_name text  NOT NULL
  created_at   timestamptz
```

### Tipos (críticos para a migração não quebrar)
- `characters.id` é `String @default(uuid())` no Prisma → coluna **`text`** no Postgres
  (não `uuid` nativo). Toda FK para `characters` deve ser **`text`**.
- `characters.user_id` é **`text`** guardando o uid. Comparações em RLS com `auth.uid()`
  (que é `uuid`) exigem **cast**: `user_id = auth.uid()::text`.
- Tabelas novas usam **`uuid` nativo** para `id`, `mestre_id`, `user_id` (casam com
  `auth.users.id`); **`character_id` é `text`** (casa com `characters.id`).

### Decisões de modelagem
1. **`mestre_id` direto em `mesas`** (e o mestre também é uma linha em `mesa_members`
   com `role='mestre'`). Redundância proposital: permite checar "sou o mestre?" **sem
   consultar `mesa_members`**, evitando recursão de RLS. O roster lista todos de uma
   tabela só.
2. **`character_id` é `text` e anulável.** Anulável porque o mestre entra sem
   personagem; o jogador preenche ao ingressar.
3. **Membership é persistente.** Ingressar (código + escolher personagem) acontece
   **uma vez** e cria uma linha durável. Reabrir a sala depois é só acessar
   `/mesas/[id]` — sem código, sem re-escolher personagem.
4. **`status` é a alavanca do "reiniciar".** Mestre arquiva (`archived`) e reabre
   (`active`); roster e personagens persistem. `join_mesa` recusa mesa arquivada;
   membros existentes seguem membros.

### Propriedade do schema (onde as tabelas "moram")
- `mesas`, `mesa_members`, `profiles` + RLS + funções + triggers → **migrações SQL do
  Supabase** (`supabase/migrations/`), fonte da verdade do domínio multiplayer.
- `characters` e demais tabelas existentes → continuam no **Prisma**.

### ⚠️ Ponto técnico mais importante do design
O **RLS só vale quando o acesso passa pelo client do Supabase** (que carrega o JWT do
usuário). O **Prisma conecta com privilégio total e IGNORA o RLS.** Portanto:

> **Todo acesso ao domínio da mesa usa o client do Supabase, não o Prisma.**
> O Prisma permanece apenas no CRUD de personagem já existente.

Isso também é necessário porque o Realtime (presença/espólio) exige o client do
Supabase de qualquer forma.

---

## Seção B — Modelo de acesso (RLS + funções)

Tabelas travadas por políticas; operações que cruzam fronteira de usuário passam por
**3 funções `SECURITY DEFINER`** (rodam com privilégio elevado, de forma controlada).

### Políticas RLS

**`mesas`** (RLS ligado):
- **SELECT**: `mestre_id = auth.uid()` **ou** `is_mesa_member(id)`
- **INSERT**: `mestre_id = auth.uid()` (não cria mesa no nome de outro)
- **UPDATE / DELETE**: `mestre_id = auth.uid()`

**`mesa_members`** (RLS ligado):
- **SELECT**: `is_mesa_member(mesa_id)` (membros veem o roster da própria mesa)
- **INSERT**: `user_id = auth.uid()` (só insere linha sua)
- **UPDATE**: linha própria (`user_id = auth.uid()`) **ou** mestre da mesa
- **DELETE**: linha própria (sair) **ou** mestre (expulsar)

**`profiles`** (RLS ligado):
- **SELECT**: autenticado (perfis são "públicos" entre usuários logados — só
  `display_name`, sem dado sensível).
- **UPDATE**: linha própria (`user_id = auth.uid()`).
- **INSERT**: via trigger (ver Seção C), não diretamente pelo usuário.

**`characters`**: **RLS não é alterado** — continua dono-só. Info básica para o roster
é exposta **somente** via `get_mesa_roster` (controle por coluna).

### Recursão de RLS (e solução)
Uma política de `mesa_members` que consulta `mesa_members` causa **recursão infinita**.
Solução padrão Supabase — função `SECURITY DEFINER` que checa associação por fora do RLS:

```sql
create function is_mesa_member(_mesa_id uuid) returns boolean
language sql security definer stable as $$
  select exists (
    select 1 from mesa_members
    where mesa_id = _mesa_id and user_id = auth.uid()
  );
$$;
```

### As 3 funções (a "interface" do domínio)

1. **`create_mesa(name text)`** — gera um `invite_code` curto único (re-gera em caso de
   colisão; `UNIQUE` garante), insere a `mesa` (`mestre_id = auth.uid()`) **e** a linha
   de membership do mestre; retorna a mesa.

2. **`join_mesa(code text, character_id text)`** — `SECURITY DEFINER`. Resolve o
   "ovo-e-galinha" (para entrar é preciso achar a mesa pelo código, mas o SELECT exige
   ser membro). Acha a mesa pelo código e insere **a membership do chamador**.
   **Validações obrigatórias:**
   - código existe → senão erro "código inválido";
   - mesa não está `archived` → senão recusa;
   - **`character_id` pertence a `auth.uid()`** → senão rejeita (trava de segurança:
     impede sentar personagem de outra pessoa);
   - já é membro → **idempotente** (retorna a membership existente, sem erro).

3. **`get_mesa_roster(_mesa_id uuid)`** — `SECURITY DEFINER`. Primeiro confere que o
   chamador é membro; retorna **apenas colunas seguras**:
   `{ user_id, display_name, role, character_id, character_name, class_name, level }`.
   É assim que membros veem nome/classe/nível **sem** abrir a ficha completa no RLS de
   `characters` (controle por coluna, que RLS sozinho não dá). `class_name` vem do
   join `character_classes → classes` (classe principal).

---

## Seção C — Fluxo de auth (magic link)

### Refactor de helpers (necessário e justificado)
Hoje o client do Supabase está embutido inline em `src/app/api/characters/route.ts`.
Vira helpers compartilhados (e a rota de personagens passa a usá-los — melhoria pontual
sem mudança de comportamento):

```
src/lib/supabase/
  client.ts      → createBrowserClient()    (componentes client)
  server.ts      → createServerClient()      (Server Components + route handlers)
  middleware.ts  → updateSession(request)     (renova a sessão a cada request)
```

### Fluxo ponta a ponta
```
/login ─(digita email)→ signInWithOtp({ email, emailRedirectTo: <site>/auth/callback })
   │                          │
   │                          ▼
   │                   "Confira seu email" ─(clica no link)→ /auth/callback
   │                                                              │
   │                                            exchangeCodeForSession(code)
   │                                            grava cookie de sessão
   │                                                              ▼
   └──────────────────────────────────────────────────→ redirect → /mesas (ou ?next=)
```

**Peças:**
- `src/app/login/page.tsx` — input de email → `signInWithOtp` → estado "confira seu email".
- `src/app/auth/callback/route.ts` — troca código por sessão, grava cookie, redireciona.
- **Logout** — `signOut()` → volta para `/login`.

### `middleware.ts` (raiz) — duas funções
1. **Renova a sessão** em todo request (padrão Supabase SSR).
2. **Protege rotas**: não-logado em `/mesas`, `/mesas/[id]` → redireciona para
   `/login?next=<rota>`.

### Bootstrap de `profiles` via trigger (sem código de app)
Trigger em `auth.users` (AFTER INSERT) cria automaticamente a `profiles` com
`display_name` = prefixo do email. Usuário pode editar depois. Impossível "esquecer"
de criar; nenhuma lógica de app envolvida.

---

## Seção D — Fluxos da mesa + presença em tempo real

### Tela `/mesas` (minhas mesas)
Lista mesas onde sou mestre ou jogador, + dois botões:
- **Criar mesa** → `create_mesa(name)` → mostra o código de convite.
- **Entrar com código** → fluxo 1b em 2 passos:
  `digita código → escolhe qual personagem levar (dos meus) → join_mesa(code, character_id)`.

### Tela `/mesas/[id]` (a "sala")
- **Roster** (persistente): `get_mesa_roster(mesa_id)` → "Fulano jogando *Thalor,
  Guerreiro nv 3*", com papéis.
- **Mestre** vê o código de convite para compartilhar a qualquer momento; pode
  **arquivar/reabrir** a mesa.
- **Jogador** pode trocar o personagem que trouxe (update na própria linha — ação
  deliberada, **nunca** forçada a cada acesso) ou **sair**.
- **Presença** (efêmera) sobreposta ao roster (bolinha verde em quem está online).

### Presença em tempo real — separada do roster
```
ROSTER (persistente)            PRESENÇA (efêmera)
quem ENTROU na mesa             quem está CONECTADO agora
fonte: banco (RPC)              fonte: canal Realtime  mesa:{id}
muda raramente                  muda o tempo todo (abrir/fechar aba)
```
- Cada sala aberta assina `mesa:{mesa_id}` e faz `track({ user_id, display_name })`.
  O **Presence** do Supabase mantém em memória quem está conectado e **remove
  automaticamente** quem desconecta. Nada vai para o banco.
- UI **funde os dois**: mostra todos os membros, marca os presentes.
- **Autorização do canal (Fatia 1):** o client só assina `mesa:{id}` de mesas das
  quais é membro (o RLS já controla o que ele enxerga). *Realtime Authorization* fica
  como endurecimento futuro.
- **Reuso futuro:** o canal `mesa:{id}` é o mesmo cano que o espólio em tempo real vai
  usar (pedir/rolar/trocar). A Fatia 1 valida esse caminho com a coisa mais simples
  possível: presença.

---

## Seção E — Estrutura, erros e testes

### Estrutura de arquivos (padrão App Router existente)
```
middleware.ts                          ← raiz: renova sessão + protege rotas
supabase/migrations/                   ← SQL: tabelas + RLS + 3 funções + triggers

src/lib/supabase/{client,server,middleware}.ts   ← helpers (refactor da Seção C)
src/lib/mesa/                          ← chamadas RPC tipadas: createMesa, joinMesa, getRoster
src/hooks/useMesaPresence.ts           ← assina canal Realtime, faz track de presença

src/app/login/page.tsx
src/app/auth/callback/route.ts
src/app/mesas/page.tsx                 ← lista + criar + entrar com código
src/app/mesas/[id]/page.tsx            ← a sala: roster + presença

src/components/mesa/                    ← RosterList, PresenceDot, CreateMesaForm,
                                          JoinMesaForm, InviteCode
```
- Validação de input (criar/entrar) com **Zod**, igual ao padrão da rota de personagens.
- Tipos TS do domínio mesa via **geração do Supabase** (mesa não está no Prisma).

### Tratamento de erros / casos de borda
| Situação | Comportamento |
|----------|---------------|
| Link mágico expirado/inválido no callback | Página amigável → "peça um novo link" |
| `join_mesa` com código inexistente | Erro claro "código inválido" |
| `join_mesa` em mesa arquivada | Recusa (membros existentes seguem membros) |
| `join_mesa` quando já sou membro | Idempotente — retorna membership existente |
| `join_mesa` com personagem que não é meu | Rejeitado na função |
| Colisão de `invite_code` no `create_mesa` | Re-gera até ser único (`UNIQUE` garante) |
| Mesmo usuário em 2 abas | Dedupe por `user_id` na presença |
| Queda de rede | Realtime reconecta sozinho; presença se restabelece |
| Negação de RLS | UI trata como "não encontrado/sem acesso" (não vaza existência) |
| Realtime fora do ar | Degradação suave: roster (banco) carrega; só presença para de atualizar |

### Testes
Ferramenta já instalada: **Vitest ^4.1.8** (`npm test`), com cultura de testes colocados
`*.test.ts`, factories e descrições em PT (forte cobertura do Grant engine, calculator e
store). **Não existem** testes de banco/API/componente hoje.

O ponto **crítico** desta fatia é a **camada de banco** (RLS + as 3 funções
`SECURITY DEFINER`): bug ali é **buraco de segurança**, não cosmético.

- **Unit (segue o padrão existente, colocado `*.test.ts`):** lógica TS pura — schemas
  Zod de criar/entrar, helper de formato do `invite_code`, dedupe de presença.
- **Integração de banco (capacidade NOVA — não existe hoje):** testes com **dois
  usuários** batendo nas RPCs/RLS, afirmando fronteiras de acesso, rodando contra o
  **stack local do Supabase** (`supabase start`) via Vitest:
  - "usuário B **não** lê a mesa do A";
  - "`join_mesa` rejeita personagem que não é meu";
  - "não-membro **não** chama `get_mesa_roster`";
  - "mestre arquiva → `join_mesa` recusa";
  - "`join_mesa` repetido é idempotente".
- **Fora de escopo agora:** testes de componente/UI e E2E (consistente com as lacunas
  já existentes).

---

## Sequência do épico (contexto, não escopo desta fatia)
```
Fatia 1: auth real + mesa + presença   ← ESTE SPEC
Fatia 2: combate (encontro, iniciativa, alvos)
Fatia 3: espólio (drop, pedido, rolagem, distribuição, troca em tempo real)  ← objetivo final
```
Cada degrau é a base do próximo; o estado de sessão (encontro/loot) será uma camada
**resetável** por cima da mesa persistente.

---

## Critérios de aceite da Fatia 1
- [ ] Usuário consegue logar via magic link (login → email → callback → sessão).
- [ ] Rotas `/mesas` e `/mesas/[id]` protegidas; não-logado é redirecionado.
- [ ] `profiles` criado automaticamente no primeiro login (via trigger).
- [ ] Mestre cria mesa e recebe um código de convite único.
- [ ] Jogador entra com o código escolhendo um personagem; membership persiste.
- [ ] Reabrir a sala não exige re-entrar nem re-escolher personagem.
- [ ] Roster mostra membros + papel + personagem (nome/classe/nível), sem expor a ficha completa.
- [ ] Presença em tempo real marca quem está online; some ao desconectar.
- [ ] Mestre arquiva/reabre a mesa; `join_mesa` recusa mesa arquivada.
- [ ] Testes de integração de RLS/funções (dois usuários) passam contra Supabase local.
- [ ] RLS impede acesso cruzado (verificado por teste).
</content>
</invoke>
