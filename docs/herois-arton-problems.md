# Heróis de Arton — status da integração e plano de ação

Complemento adicionado: `livros/herois-arton/01-campeoes-arton` (accessible-tormenta-main).
Escopo desta rodada: **raças, origens e classes**. Poderes gerais de classe
(capítulo 2 do livro) e tabelas de personalização ficaram de fora — não
pedidos.

## O que está feito

- **5 raças** (Duende, Eiradaan, Galokk, Meio-Elfo, Sátiro) — grants completos
  em `src/lib/constants/raceGrants.ts` + `src/lib/data/abilities.ts`, seed em
  `prisma/seed.ts`.
- **30 origens** — `src/lib/constants/origins.ts` + poderes concedidos em
  `src/lib/data/powers/origin.ts`.
- **15 classes** (Treinador + 14 variantes) — um `ClassDef` por classe em
  `src/lib/data/classes/*.ts`, registradas em `classes/index.ts`, seed em
  `prisma/seed.ts`, habilidade de 1º nível em `classAbilities.ts` (mostrada no
  picker de criação).
- **UI**: `ChoiceList` (raça/classe/origem) agora agrupa por
  `supplementSource` em seções recolhíveis, com "Ameaças de Arton" como
  placeholder desabilitado em todas as três.
- **Visibilidade**: `src/lib/entitlements.ts` libera "Heróis de Arton" para
  todo mundo via `DEV_UNLOCKED_BOOKS` (temporário, comentado no código).
- `npx tsc --noEmit` limpo; suite de testes (exceto os de integração que já
  falhavam antes, por dependerem de Supabase local rodando) 100% verde.

## Decisão de arquitetura: por que "partial"

Este catálogo já tinha o campo `completeness?: "partial"` para classes cujo
PV/PM/perícias estão corretos mas a progressão de habilidades por nível
ainda não está no motor de grants — usado por várias das 14 classes do
livro básico. As 15 classes novas seguem o mesmo padrão: **estrutura real,
só a habilidade de 1º nível modelada**. Não é atalho desta sessão, é a
convenção já existente do projeto.

## Lacunas conhecidas (por área)

### Classes — só o 1º nível está modelado
Todas as 15 classes têm PV/PM/perícias/proficiências corretos (extraídos do
livro) e a habilidade de 1º nível como `AbilityDef` real. **Nada do 2º nível
em diante está no motor de grants** — nomes das habilidades faltantes estão
listados dentro de cada arquivo `src/lib/data/classes/*.ts` (comentário) e
nos relatórios dos agentes (arquivados no histórico da sessão).

Destaques que precisam de trabalho de engine, não só de conteúdo:
- **Treinador**: depende inteiramente do "Melhor Amigo", um companion com
  ficha própria (PV/PM/ataques/truques evoluindo por nível de treinador) —
  não existe no motor hoje. O sistema de `companions.ts` atual modela
  parceiros como item equipável com um `skillBonus` fixo, não uma entidade
  com progressão. É a maior peça de trabalho pendente do complemento.
- **Necromante/Usurpador/Ventanista**: acesso a magia com regras especiais
  (restrição de escola, custo em PV em vez de PM, teste de Enganação para
  "roubar" magia divina) — hoje só têm `spellAccess` genérico, sem as
  restrições/condições narradas no livro.
- **Duelista/Inovador**: a escolha forçada "Luta ou Pontaria" do livro-base
  foi dobrada dentro de `skillList` em vez de virar um `skillChoice` de
  verdade — funciona, mas não impede tecnicamente escolher as duas.

### Raças — mecânicas sem `Grant` type equivalente
Lista completa em
[`docs/superpowers/plans/herois-arton-races-draft.md`](../superpowers/plans/herois-arton-races-draft.md)
("Known gaps", 15 itens). Resumo dos mais relevantes:
- **Duende** é a raça mais afetada: metade das habilidades (Encantar
  Objetos, Maldição, Metamorfose Animal, Sonhos Proféticos, Velocidade do
  Pensamento) são ações totalmente bespoke sem Grant type — ficam só com
  `description` (mesmo padrão já usado por `desejos` do Qareen). O campo
  único `Race.size` do schema também não comporta o Tamanho variável do
  Duende (mesma limitação documentada pro Suraggel) — fixado em "Médio" no
  seed, mas a ficha real resolve o tamanho certo via o `choice` de raça.
- **Eiradaan** "Canção da Melancolia" (rola dois dados, usa o pior) exige um
  Grant de "método de rolagem alterado", que não existe — hoje o sistema só
  soma bônus/penalidade fixos.
- **Sátiro**: `creatureType` fixado como "Espírito" no seed (mesmo tipo de
  Duende/Eiradaan/Sílfide/Suraggel) — o texto mecânico da ability confirma
  isso, embora seja narrativamente descrito como "humanoide feérico".
- Um `spellId` referenciado pelo livro (`invisibilidade`, 1º círculo) não
  existe no catálogo — a ability do Duende foi apontada para
  `invisibilidade-2` (2º círculo, mesma família de efeito) como aproximação.

### Origens — todas são "Origens Especiais"
O livro deixa isso explícito em nota própria: diferente das origens do
livro básico (menu "escolha 2 de N"), as 30 origens de Heróis de Arton dão
**treinos fixos + uma habilidade nomeada única**. Foram modeladas assim —
sem o wrapper de escolha das origens canônicas. Algumas habilidades
referenciam poderes de classe existentes (Escriba → "Lendas e Histórias" do
Bardo/Inventor; Menestrel → poder de Música à escolha) e ficaram como texto
descritivo em vez de conceder o poder de fato, já que esses poderes têm
pré-requisito de classe que não faz sentido contornar via origem.

## Plano de ação sugerido (por prioridade)

1. **Rodar o seed** (`npm run db:seed`) contra o banco de destino — não
   executei isso nesta sessão por ser uma escrita direta no banco (raças e
   classes só aparecem na criação de personagem depois disso rodar). Não
   tentei adivinhar qual ambiente é seguro popular.
2. **Verificação visual manual**: abrir o fluxo de criação de personagem e
   conferir os três novos grupos recolhíveis (raça/classe/origem) depois do
   seed — não fiz isso nesta sessão (precisa do banco populado primeiro).
3. **Motor de companion (Treinador)** — maior item de engenharia pendente;
   provavelmente merece um design próprio antes de implementar (entidade com
   PV/PM/ataques/nível), não só mais Grant types.
4. **Progressão 2º nível+ das 15 classes** — trabalho de conteúdo puro
   (adicionar entradas a `grantsByLevel`), sem bloqueio de arquitetura; pode
   ser feito incrementalmente, classe por classe.
5. **Antes do lançamento comercial do suplemento**: remover
   `"Heróis de Arton"` de `DEV_UNLOCKED_BOOKS` em `src/lib/entitlements.ts` e
   restaurar o teste `entitlements.test.ts` ao gate real (comprado via
   `user_entitlements`).
6. **Ameaças de Arton**: os três pickers já têm o placeholder "em breve"
   pronto — quando o conteúdo desse livro chegar, basta seguir o mesmo padrão
   usado aqui (raças/origens/classes + `supplementSource: "Ameaças de
   Arton"`) e o placeholder vira o grupo real automaticamente.
