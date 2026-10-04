# T20 Tracker — Forja, fase 1: poderes e itens homebrew na mesa (Design)

**Data:** 2026-09-30 · **Status:** aprovado pelo usuário em 2026-09-30 (as três decisões: cópia na ficha, não aprovado permitido com selo, qualquer membro propõe e só o mestre aprova) · **Branch alvo:** `claude/technical-audit-refactoring-x6q1xj`

## Objetivo

Tirar a Forja do "em breve" com a menor fatia que já é útil numa mesa de verdade:

> O jogador (ou o mestre) cria um **poder** ou um **item** homebrew, com
> efeitos que o motor calcula de verdade; o mestre **aprova** esse conteúdo na
> campanha; e ele entra na ficha — o poder pelos Extras, o item pela mochila.

Raça, classe e origem homebrew, a vitrine pública da comunidade e o uso de
homebrew nas escolhas de nível ficam para depois (ver "Fora de escopo").

## O que já existe e esta fase aproveita

| Peça | Onde | O que resolve |
|---|---|---|
| Contrato de efeitos serializável | `types/grants.ts` | Poder e item já descrevem tudo como `Grant[]` — JSON puro, inclusive condições (`Predicate`). |
| Validador na fronteira | `lib/engine/grantSchema.ts` | `validarGrants()` separa efeitos válidos dos inválidos, com caminho e mensagem por erro. Feito para o editor da Forja. |
| Motor com catálogo injetável | `engine/character.ts` (`powerCatalog`, `itemCatalog`) | Conteúdo de fora do repositório entra sem mudar o motor. |
| Item custom com definição embutida | `creationState.ts` (`customDef`) | A ficha já guarda a definição completa de um item fora do catálogo e o reidrata. |
| Extras do mestre | `ExtrasPanel.tsx` (`extraPowers`) | Caminho de "poder concedido fora das regras", sem orçamento nem pré-requisito. |
| Tabela `homebrew_content` | migração `20260724100000` | Existe em produção, **vazia** (conferido em 2026-09-30, só leitura). Pode ser redesenhada sem migrar dados. |

## Decisões propostas

| Tema | Proposta | Por quê |
|---|---|---|
| Tipos na fase 1 | **Poder** e **item** | São os formatos mais simples de efeito e cobrem o pedido mais comum ("o item mágico da campanha", "o poder que o mestre inventou"). |
| Onde o conteúdo vive | **Do autor**, e ligado a mesas por **aprovação** | Um poder pode valer em mais de uma campanha; aprovar é decisão de cada mestre. |
| Como a ficha guarda | **Cópia (snapshot) na ficha**, com aviso de "versão nova" | A ficha continua abrindo se o autor apagar ou editar o conteúdo; o mestre vê a ficha sem precisar de permissão sobre o homebrew; editar um poder não muda fichas em silêncio (mesmo princípio de `docs/mesa-catalogo.md`: "fichas que já existem não mudam"). |
| Homebrew não aprovado numa ficha de mesa | **Permitido, mas marcado** "não aprovado nesta mesa", visível ao mestre | Bloquear exigiria revalidar fichas antigas. Marcar deixa a conversa com o mestre, como os Extras já fazem. |
| Editor | **Formulário guiado** para os efeitos comuns + **modo avançado** (JSON validado) | O formulário cobre a maioria; o JSON garante que nada do motor fica inacessível. |
| Vitrine pública (`/forja`) | Continua "em breve" | Vitrine pública exige moderação e cuidado com texto licenciado da Jambô — é outra fase. |

## Modelo de dados

A `homebrew_content` atual é trocada (está vazia). A coluna `mesa_id` sai: o
vínculo com mesa passa para uma tabela própria, que é onde mora a aprovação.

```sql
-- Conteúdo do autor.
homebrew_content (
  id          uuid pk,
  owner_id    uuid → auth.users, on delete cascade,
  kind        text check (kind in ('raca','classe','origem','poder','item')),
  name        text check (char_length between 1 and 80),
  description text check (char_length <= 4000),
  payload     jsonb check (pg_column_size(payload) <= 32768),  -- Power ou CreationItemDef, sem nome/descrição
  version     int not null default 1,       -- sobe a cada edição (trigger)
  created_at, updated_at
)

-- Conteúdo proposto/aprovado numa campanha.
mesa_homebrew (
  mesa_id         uuid → mesas, on delete cascade,
  homebrew_id     uuid → homebrew_content, on delete cascade,
  status          text check (status in ('proposto','aprovado','recusado')),
  versao_aprovada int null,   -- última versão que o mestre aprovou
  proposto_por    uuid → auth.users,
  decidido_por    uuid null,
  decidido_em     timestamptz null,
  primary key (mesa_id, homebrew_id)
)
```

**Edição depois da aprovação.** Editar o conteúdo sobe a versão (trigger), e
a relação aprovada volta para `'proposto'` na versão nova. A versão já aprovada
continua valendo: uma ficha é "aprovada nesta mesa" quando a versão da cópia
dela é ≤ `versao_aprovada`. Recusar a versão nova não desfaz a aprovação da
anterior.

**RLS** (o gate é o banco, como no resto das mesas):

- `homebrew_content`
  - select: o dono, ou membro de uma mesa onde o conteúdo foi proposto ou aprovado;
  - insert/update/delete: só o dono.
- `mesa_homebrew`
  - select: membro da mesa;
  - **sem escrita direta** (insert/update/delete revogados). Toda escrita passa por RPC, como em `mesa_members`:
    - `forja_propor(mesa, conteúdo)`: o dono do conteúdo, sendo membro de uma mesa ativa. Se ele é o mestre, entra direto como `'aprovado'`;
    - `forja_decidir(mesa, conteúdo, aprovar)`: só o mestre. Aprovar grava a versão atual em `versao_aprovada`;
    - `forja_retirar(mesa, conteúdo)`: o mestre, ou o dono do conteúdo.

O roteiro `supabase/roteiros/forja_rls.sql` confere essas regras num Postgres local (15 cenários).

Isso fecha a brecha registrada em `docs/mesa-catalogo.md`: hoje o insert não
confere se quem cria é membro da mesa.

**Validação** em duas pontas, seguindo a regra do `grantSchema.ts` ("o
validador nunca é ignorado"):

1. **Ao salvar**, no editor: schema zod por tipo (`PoderDaForjaSchema`, `ItemDaForjaSchema`), com os efeitos passando por `validarGrants`.
2. **Ao carregar**, na lista da Forja e ao reidratar a ficha: o mesmo schema. Efeito inválido é descartado e registrado em log; o resto do poder continua valendo.

Não há validação de formato no banco além de tamanho: `payload` chega por
supabase-js, e o motor nunca lança com dado ruim (`robustez.test.ts`).

## Identidade do conteúdo

- **Poder:** id `forja:<uuid>`. Não colide com ids do livro e deixa claro de onde veio o efeito no detalhamento da ficha.
- **Item:** o catálogo de itens é indexado por **nome**, e `resolveRef` dá preferência ao livro. Um item homebrew chamado "Adaga" seria trocado pela Adaga do livro na reidratação. Por isso o editor **recusa nome que já existe no catálogo** (comparação sem acento nem maiúscula). A referência na ficha guarda também `forja: { id, version }`.

## Como entra na ficha

### Snapshot no `CreationStateBlob`

```ts
// novo campo — ausente em fichas antigas = {}
poderesDaForja: Record<string, { version: number; def: Power }>;
// CreationItemRef ganha:
forja?: { id: string; version: number };   // customDef continua sendo a definição
```

`parseCreationStateBlob` valida cada poder com o schema (ver "Validação").

### Motor

`deriveFromBuilder` hoje passa `powerCatalog: ALL_POWERS`. Passa a passar
`ALL_POWERS + poderes da Forja da ficha`. A lista combinada precisa ser
**memoizada pela identidade do snapshot**: `abilityDefsFor` guarda cache por
catálogo, e montá-lo de novo custava 15,7 ms por derivação (comentário em
`character.test.ts`). Um array novo a cada render desfaria esse cache.

### Poder: pelos Extras

O `ExtrasPanel` ganha a aba **"Da Forja"**. Ela lista:

- os poderes do próprio jogador;
- numa ficha de mesa, os aprovados na mesa, que aparecem primeiro com o selo "aprovado".

Adicionar copia a definição para `poderesDaForja` e o id para `extraPowers`.
Os pré-requisitos aparecem no card mas não travam, como já acontece nos Extras.

### Item: pela mochila

O `BackpackEditor` ganha a origem **"Da Forja"**, com a mesma lista (meus e
aprovados na mesa). Adicionar cria um item `custom` com `customDef` e
`forja: { id, version }`. Daí em diante vale o caminho que já existe (equipar,
grants de item, carga).

### Versão nova

Quando a versão da Forja for maior que a da ficha, o card mostra "versão nova
disponível — atualizar". Atualizar troca a cópia. Nada muda sem o jogador
tocar.

### Selo para o mestre

Na ficha de um jogador da mesa, o poder ou item que vem da Forja e **não está
aprovado nesta mesa** mostra o selo "Forja · não aprovado".

## Telas

| Rota | Conteúdo |
|---|---|
| `/forja/criar` | Escolha do tipo (poder/item; raça, classe e origem aparecem como "em breve") → editor. |
| `/forja/[id]/editar` | O mesmo editor, com os dados carregados. Só o dono. |
| `/forja/minha` | Minhas criações: tipo, nome, versão, em quais mesas está (proposto/aprovado/recusado). Ações: editar, propor a uma mesa (lista as mesas de que sou membro), apagar. |
| `/mesas/[id]/forja` | **Forja da campanha**: propostas pendentes (o mestre aprova/recusa) e aprovados. O mestre também pode adicionar conteúdo dele direto. Link a partir das ferramentas do mestre e da sala. |
| `/forja` | Continua o placeholder "Explorar a Forja — em breve", com um link para "Minha Forja". |

### Editor

- **Comum aos dois tipos:** nome, descrição e efeitos.
- **Poder:** categoria (combate, destino, magia, Tormenta, concedido); ativação (passivo ou ativo — o ativo vira toggle na ficha); pré-requisitos (atributo mínimo, nível, perícia, outro poder).
- **Item:** categoria, preço, espaços, slot. Para arma: dano, crítico e categoria. Para armadura ou escudo: defesa e penalidade.
- **Efeitos — formulário guiado** para os tipos mais usados: atributo, bônus em perícia, Defesa, PV, PM, resistência, deslocamento, bônus de ataque e dano, sentido, proficiência e treinar perícia. Cada um aceita "só quando…" com as condições simples do `Predicate` (escudo equipado, nível mínimo, atributo mínimo).
- **Efeitos — modo avançado:** um campo de JSON com a lista de grants, validado a cada tecla pelo `validarGrants`. Mostra os erros com o caminho e o efeito com problema destacado.
- **Prévia ao vivo:** escolho um dos meus heróis e vejo o antes/depois dos números (Defesa, perícias, PV, PM, ataques) com o poder ou item aplicado. A prévia usa o próprio `deriveCharacter`. Sem herói, a prévia usa um personagem de exemplo de nível 5.

## Testes

- **Schemas:** payload válido passa; efeito inválido é descartado com caminho; nome duplicado do catálogo é recusado; limites de tamanho.
- **`creationState`:**
  - ida e volta com `poderesDaForja` e `forja` no item;
  - blob antigo sem os campos → `{}`;
  - poder com efeito inválido reidrata sem esse efeito.
- **Motor:** poder da Forja via Extras muda a derivação; o catálogo memoizado não é remontado entre derivações com o mesmo snapshot.
- **RLS:** roteiro SQL manual, e no CI se couber no setup atual. Cobre:
  - não-membro não propõe;
  - jogador não aprova;
  - o mestre não edita o conteúdo alheio, só a decisão.
- **Manual (build de produção local):**
  1. criar poder e item;
  2. propor na mesa;
  3. aprovar como mestre;
  4. adicionar na ficha;
  5. editar na Forja e ver "versão nova";
  6. apagar na Forja e confirmar que a ficha continua abrindo.

## Ordem de entrega (PRs pequenos)

1. **Fundação:** migração nova, schemas de payload, snapshot no `creationState`, catálogo combinado no `deriveFromBuilder`. Sem UI.
2. **Editor + Minha Forja**, para poder e item.
3. **Uso na ficha:** aba "Da Forja" nos Extras e na mochila, versão nova, selo "não aprovado".
4. **Forja da campanha:** propor, aprovar e recusar.

## Fora de escopo (fases seguintes)

- **Homebrew nas escolhas normais** (poder de classe/geral ao subir de nível, escolhas de origem). Exige trocar os imports diretos de `ALL_POWERS` e `CREATION_ITEMS` em cerca de 8 componentes por um provedor de catálogo. É o "terceiro eixo" de `mesa-catalogo.md`.
- **Itens da Forja na loja e no baú do mestre.** Hoje os dois usam os nomes de `CREATION_ITEMS`.
- **Raça, classe e origem homebrew.** Formatos grandes, com escolhas em cascata.
- **Explorar a Forja pública:** publicar, avaliar, versionar, copiar para a minha Forja, moderar e denunciar.
- **Exportar/importar** conteúdo como arquivo.

## Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Homebrew desbalanceado | Decisão do mestre — é para isso que existe a aprovação; o selo "não aprovado" torna o uso visível. |
| Payload malicioso ou gigante | Limite de tamanho no banco; schema na leitura; o motor não lança; texto sempre renderizado como texto (sem HTML). |
| Cache do motor desfeito pelo catálogo combinado | Memoizar pela identidade do snapshot, com teste. |
| Item homebrew trocado pelo do livro | Nome único contra o catálogo, conferido no editor e no schema. |
| Texto licenciado copiado para o homebrew | Na fase 1 o conteúdo é privado/da mesa, como uma anotação. Na fase pública, termos de uso e denúncia. |
