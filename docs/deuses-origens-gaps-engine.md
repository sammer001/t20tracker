# Gaps de engine — Deuses e Origens (T20 JDA)

> Contexto: os 20 deuses do Panteão (crenças, símbolo, energia, arma
> preferida, devotos, poderes concedidos, obrigações) estão cadastrados em
> `src/lib/data/divindades/` (Khalmyr/Tenebra/Wynna em arquivo próprio,
> os outros 17 em `pantheon.ts`) e aparecem na UI de Devoção
> (`DevotionSelection.tsx` lê `DIVINDADES` diretamente — nenhuma mudança de
> UI foi necessária, só faltavam os dados). As 30 origens do livro básico
> estão cadastradas em `src/lib/constants/origins.ts` (16 preenchidas nesta
> sessão: 14 stubs vazios + Charlatão + Herói Camponês), com os poderes
> exclusivos correspondentes em `src/lib/data/powers/origin.ts`.
> `npx tsc --noEmit` limpo, 293 testes passando (incl. novo
> `divindades/index.test.ts` confirmando os 20 deuses e paridade
> poder-concedido, mais a rede de paridade existente de origens⊇poderes).

Prioridade = impacto (quão frequentemente a mesa esbarra nisso) × custo de
implementar.

---

## P0 — bloqueia funcionalidade básica

### 1. Rota de criação de personagem exige login — não verificado ao vivo no navegador
Tentei abrir `/forja/criar` no preview sem sessão autenticada (Supabase) e a
rota redireciona para a home. Não há usuário de teste disponível neste
ambiente. **A verificação desta sessão foi estrutural** (testes de
paridade + contagem), não um clique real na tela de Devoção.

**Ação sugerida:** ter um usuário/mesa de teste (ou um modo "preview sem
login" atrás de flag de dev) para permitir QA visual de fluxos de criação
sem depender de credenciais reais.

### 2. Rastreio de violação de Obrigações & Restrições
O texto de `obrigacoes` está cadastrado para os 20 deuses, mas **nada no
motor lê ou aplica** a penalidade descrita em `06-deuses.md` (1ª violação
na aventura → perde todos os PM até o próximo dia; 2ª violação → só
recupera com penitência). `DevotionState.pmBlocked` existe no tipo mas
não vi nenhum lugar que o seta a partir de uma violação real — é campo
morto hoje.

**Por que P0:** sem isso, a Devoção é só flavor + poderes; a metade do
contrato ("segue obrigações, ganha poderes") não é imposta em lugar nenhum.
Precisa de UI para o jogador/mestre marcar "violei" e o motor debitar PM.

---

## P1 — mecânica de deus/origem específica, sem home no Grant

### 3. "Qualquer raça/classe" na elegibilidade de devoção
Thwor ("qualquer humanoide") e Valkaria ("todas as classes") foram
aproximados em `pantheon.ts` com **listas exaustivas** de raças/classes
conhecidas hoje (`ALL_KNOWN_RACES`/`ALL_KNOWN_CLASSES`), não um flag
estrutural. Se uma raça nova for adicionada ao jogo depois, alguém precisa
lembrar de adicioná-la manualmente a essas duas listas ou Thwor "esquece"
de aceitá-la.

**O que falta:** `Divindade.devotos` aceitar `races: "any"` / `classes: "any"`
como valor especial, checado em `isGodSelectable` (`lib/engine/devotion.ts`).

### 4. Obrigações com efeito mecânico direto (não só texto)
Vários textos de obrigação já viram regra jogável clara, mas sem grant:
- **Megalokk:** proíbe perícias INT/CHA (exceto Adestramento/Intimidação),
  proíbe "escolher 10/20" e magias sustentadas.
- **Nimb:** –5 em perícias baseadas em Carisma (fixo, não condicional).
- **Lin-Wu:** proíbe testes de Enganação/Furtividade/Ladinagem.
- **Marah/Lena:** proíbem causar dano letal/perda de PV (Marah também
  proíbe causar condições, exceto fascinado/pasmo).
- **Aharadak/Nimb:** rolagem de 1d6 no início de cena de ação com efeito
  condicional (fascinado ímpar / confuso em 1).

**O que falta:** essas são restrições comportamentais/narrativas, não
buffs — quase nenhuma é modelável como `Grant` (que hoje só concede
coisas, não proíbe ações). Precisam de um sistema de "flags de restrição"
consultado pela UI/mestre, não pelo pipeline de derivação.

### 5. `grantedItems` de origem — a maioria não resolve a um item real
`originGrants()` empurra cada string de `grantedItems` como
`{type:"item", itemId: string}`, mas **só um punhado bate com o catálogo**
(`Arco Curto` sim; `Barraca`, `Corda`, `Gazua`, `Bússola`, `Bordão`...
não existem em `constants/items.ts`). Isso já era assim antes desta sessão
(Batedor/Eremita já usavam "Barraca") — não é regressão, mas eu adicionei
mais itens no mesmo padrão (Nômade, Pivete, Mateiro etc.) que também **não
resolvem**.

**Por que médio, não alto:** é cosmético — o item aparece na lista de
"itens de origem" da UI como texto, só não vira um `Item` de verdade no
inventário. Resolve-se expandindo `constants/items.ts` com mundanos
baratos (corda, gazua, bússola, bordão, panela, avental...).

### 6. Itens abstratos ("uma arma simples/marcial/exótica à escolha")
Capanga, Escravo, Forasteiro, Gladiador, Trabalhador (pré-existentes) e
agora também **Selvagem** e **Soldado** (arma marcial — modelei como
`choice` + query real, então esse funciona) referenciam armas por
categoria em texto solto. "Exótica" em particular não é uma
`weaponCategory` do motor (só `simples`/`marcial`) — precisa de uma
terceira categoria ou de uma tag `exotic` no catálogo de itens.

---

## P2 — qualidade de dados, baixo impacto individual

### 7. Tema visual dos 17 novos deuses é aproximado
`DomainTheme` só tem 6 baldes de cor (`justica/trevas/magia/natureza/guerra/neutro`)
para 20 domínios reais (Sol, Trapaça, Dragões, Samurai, Paz, Monstros,
Caos, Mares, Traição, Conhecimento, Goblinoides, Ressurreição, Ambição...).
Atribuí cada deus ao balde mais parecido tematicamente (ex.: Azgher/Sol →
`justica`, Oceano/Mares → `natureza`), mas é uma aproximação visual, não
uma correspondência 1:1 do livro.

**Se quiser fidelidade visual total:** criar 14 novos `DomainTheme` +
`DOMAIN_COLORS` (mais trabalho de design que de dado).

### 8. Correções pontuais de descrição feitas de passagem
`agua-no-feijao`, `cultura-exotica`, `pao-e-circo` e `desejo-de-liberdade`
em `powers/origin.ts` tinham descrições **erradas ou trocadas** de sessões
anteriores (ex.: "Água no Feijão" descrevia cozinhar 1d6 PV, mas no livro é
"gasta metade da matéria-prima em Ofício"). Corrigidas nesta sessão — não é
mais um gap, só registrado para rastreabilidade.

### 9. Sub-especialização de Ofício não existe
Origens citam "Ofício (fazendeiro)", "Ofício (minerador)", "Ofício
(cozinheiro)" como perícia distinta — o motor só tem "Ofício" genérico
(mesmo gap já registrado no relatório de poderes para Venefício/Escrever
Pergaminho). Baixo impacto: hoje treina "Ofício" mesmo, só perde a
especialização de sabor.

---

## P3 — fora do escopo de dados, decisão de produto

### 10. Deuses menores (Tibar, Rhond, Sckhar)
O livro já avisa: "regras para devotos de deuses menores serão
apresentadas em suplementos futuros" — não modelados, nem deveriam ser
ainda (não há regra publicada para cadastrar).

### 11. "Sua Própria Origem" (origem customizada/homebrew)
O livro dedica uma seção inteira a criar origens novas na mesa. Isso já é
suportado estruturalmente (é só adicionar um `OriginDef`), mas não há UI
para o **jogador** compor a própria origem em tempo de criação — só o
catálogo fixo de 30 é selecionável hoje. Não é um bug, é uma feature futura
(editor de origem custom).
