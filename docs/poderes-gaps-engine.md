# Gaps de engine — Sistema de Poderes (T20 JDA)

> Contexto: todos os poderes gerais (Combate, Destino, Magia, Tormenta) e
> concedidos (20 deuses) estão cadastrados em `src/lib/data/powers/*` e
> `src/lib/data/grantedPowers.ts`. **P0 e P1 foram resolvidos nesta sessão**
> (ver seção "O que foi feito" no fim). `npx tsc --noEmit` limpo, 298 testes
> passando (incl. 5 novos cobrindo escalonamento Tormenta, penalidade de
> Carisma e `attributeSwap`). P2/P3 seguem como estavam — não atacados.

Prioridade = impacto (quantos poderes/quão comum na mesa) × custo de implementar.

---

## ✅ P0 — resolvido

### 1. Escalonamento por contagem de poderes da Tormenta — RESOLVIDO (subset passivo)
`Scaled` ganhou a variante `porOutroPoderDaCategoria` (`src/types/grants.ts`),
resolvida em `resolveScaled` a partir de `ResolveContext.categoryCounts`
(pré-computada em `character.ts` por `countPowerCategories`, que escaneia os
grants/escolhas ANTES de resolver). Aplicado aos 6 poderes **passivos e
permanentes** de `tormenta.ts`: Antenas, Articulações Flexíveis, Carapaça,
Mãos Membranosas, Olhos Vermelhos, Pele Corrompida — o número real agora
aparece na ficha e escala com a contagem de poderes Tormenta possuídos.

**O que ficou de fora (gap novo, mais estreito):** os poderes **ativos**
que escalam (Empunhadura Rubra, Visco Rubro, Cuspir Enxame, Larva
Explosiva, Asas Insetoides, Anatomia Insana, Desprezar a Realidade,
Mente Aberrante, Corpo Aberrante, Armamento Aberrante, Legião Aberrante,
Membros Estendidos, Sangue Ácido, Fome de Mana) continuam como flag
`ability`. A ESCALA em si está resolvida (o motor sabe contar); falta o
**gatilho ativo/PM** — `Power` não carrega `pmCost`/`type` como
`AbilityDef`, então não há onde "ligar" o toggle. Modelar isso é um projeto
à parte (dar a `Power` os mesmos campos de ativação que `AbilityDef` já tem).

### 2. Perda de Carisma por poder da Tormenta — RESOLVIDO
`deriveCharacter` agora calcula `tormentaCharismaPenalty` a partir da
contagem de poderes Tormenta (mesma fonte do item 1) e subtrai de
`finalAttributes.cha` automaticamente. Fórmula `1 + floor((outros)/2)`
validada contra a progressão explícita de Afinidade com a Tormenta no
livro (1/3/5/7/9/11 poderes → Car inalterada/–1/–2/–3/–4/–5) — a ressalva
"primeiro poder não conta" da Afinidade é checada via
`resolved.abilities.has("aharadak-afinidade-com-tormenta")`. Exposto também
em `DerivedCharacter.tormentaCharismaPenalty` para a UI mostrar o motivo.

---

## ✅ P1 — resolvido

### 3. Troca de atributo em perícia/PV — RESOLVIDO (subset perícia/PV)
Novo `Grant` `attributeSwap` (`scope: {kind:"skill", skill} | {kind:"pv"}`),
consumido em `character.ts` no loop de `skillModifiers` e no cálculo de
`maxPv`. Aplicado a: **Acrobático** (Atletismo usa Destreza), **Compreender
os Ermos**/Allihanna (Adestramento usa Sabedoria), **Fé Guerreira**/Arsenal
(Guerra usa Sabedoria), **Dom da Esperança**/Marah (PV soma Sabedoria em
vez de Constituição).

**O que ficou de fora:** trocas em **ataque/dano** (Acuidade com Arma,
Arremesso Potente) continuam flag — o app ainda não tem um resolvedor de
rolagem de ataque para interceptar (só coleta `attackBonuses`/`damageBonuses`
como arrays de exibição, igual antes). Mesmo gap dependente de sistema de
combate já citado no P2 antigo.

### 4. Margem de ameaça / multiplicador de crítico — RESOLVIDO (coleta)
Novo `Grant` `critModifier` (`rangeBonus?`, `multiplierBonus?`,
`weaponGroup?`), coletado em `ResolvedGrants.critModifiers` — mesmo nível de
maturidade que `attackBonuses`/`damageBonuses` (já existentes, também só
coletados, sem resolvedor de ataque). Aplicado a Ataque Preciso, Tradição de
Lin-Wu, Arsenal das Profundezas (Oceano).

**Nuance registrada em comentário, não resolvida:** as condições que
gatiam esses bônus no livro ("uma arma, mão livre"; "proficiente em armas
marciais") não são checadas — os grants são incondicionais, mesmo padrão já
usado em poderes similares desta sessão passada (Armas da Ambição etc.).

### 5. Bônus de manobra específica — RESOLVIDO (coleta)
Novo `Grant` `maneuverBonus` (`maneuver: "derrubar"|"desarmar"|"quebrar"`,
`value`), coletado em `ResolvedGrants.maneuverBonuses`. Aplicado a Derrubar/
Desarmar/Quebrar Aprimorado — o `+2 em testes de ataque para a manobra`
agora é um número real coletado; a parte "gasta 1 PM para ataque extra" de
cada um continua como flag `ability` (mecânica ativa, mesmo gap do item 1).

### 6. "Aprende magia específica X" — RESOLVIDO (6 de ~15)
Cross-referenciado contra `constants/spells.ts`: **Dedo Verde**
(controlar-plantas), **Manto da Penumbra** (escuridão), **Palavras de
Bondade** (enfeitiçar), **Olhar Amedrontador** (amedrontar), **Farsa do
Fingidor** (criar-ilusão), **Voz da Civilização** (compreensão) agora usam
`{type:"spell", spellId, divine:true, bonusKnown:1}` de verdade. De quebra,
corrigi a descrição de **Truque de Mágica** (origem Circense), que citava
uma magia inexistente ("Imagem Silenciosa") e um mecanismo errado
("escolha uma") — o texto real ("lança as 3, só com o aprimoramento Truque,
não é magia de verdade") não cabe no grant `spell` (implicaria conjuração
real), então ficou como flag com a descrição corrigida.

**As ~9 restantes continuam flag — motivo real, não preguiça:** Acalmar
Animal, Sussurros Insanos, Toque Vampírico, Augúrio, Sopro das Uivantes **não
existem no catálogo de magias** (`constants/spells.ts` só tem ~40 magias,
todas de tradição arcana/Arcanista — não há lista de magias divinas
cadastrada). Isso é maior que o gap original sugeria: **falta o catálogo de
magias divinas**, não só a referência cruzada.

---

## P2 — impacto baixo ou mecânica rara (não atacado)

### 7. % de chance / reroll condicional
Anatomia Insana, Desprezar a Realidade (Tormenta), Almejar o Impossível
(Thwor/Valkaria), Aparência Inofensiva. Provavelmente melhor resolvido como
flag consumida em tempo de rolagem (client-side) do que `Grant` estrutural.

### 8. PM temporário cumulativo por gatilho
Êxtase da Loucura (Aharadak/Nimb), Fome de Mana (Tormenta) — depende do
sistema de combate existir primeiro.

### 9. Invocar criaturas
Servos do Dragão (Kallyadranoch), Tropas Duyshidakk (Thwor) — feature de
sistema de combate, não de ficha.

### 10. `Scaled` com divisor ("a cada 2 níveis" / "nível ímpar")
Vontade de Ferro (+1 PM a cada 2 níveis), Bênção do Mana (Wynna, +1 PM por
nível ímpar). Baixo impacto (2 poderes).

### 11. Grant types menores de carga/manobra sem home definido
Costas Largas, Inventário Organizado, Empunhadura Poderosa, Estilo
Desarmado, Fanático (ignorar penalidade de deslocamento por armadura).

### 12. Catálogo de magias divinas não existe
**Novo, descoberto ao atacar o item 6.** `constants/spells.ts` é só a lista
arcana (Arcanista). Toda magia divina citada em poderes concedidos
(Acalmar Animal, Sussurros Insanos, Toque Vampírico, Augúrio, Sopro das
Uivantes, Libertação, Voz Divina...) não tem onde existir hoje. Maior que
um "gap de referência cruzada" — é um catálogo de conteúdo inteiro faltando.

---

## P3 — estrutural, fora do sistema de poderes (não atacado)

### 13. Ativação de poderes (pmCost/type/toggle) não existe em `Power`
Descoberto ao investigar o item 1: `AbilityDef` (habilidades de classe) já
tem `type: "active"|"reaction"` + `pmCost` + o mecanismo `activeToggles` no
motor — mas `Power` (poderes gerais/concedidos) não tem esses campos, então
nenhum poder ativo (a maioria dos de Combate e Tormenta) pode ser "ligado"
de verdade, mesmo quando o `Grant` por trás já existe. Dar a `Power` os
mesmos campos de `AbilityDef` destravaria de uma vez ~20 poderes que hoje
são só flag por serem ativos, não por faltar modelagem numérica.

---

## O que foi feito nesta sessão (P0 + P1)

- **Engine (`types/grants.ts`, `lib/engine/grants.ts`, `lib/engine/character.ts`):**
  novo `Scaled.porOutroPoderDaCategoria`; novos `Grant` `attributeSwap`,
  `critModifier`, `maneuverBonus`; `ResolveContext.categoryCounts` +
  `countPowerCategories()`; penalidade de Carisma automática por poderes da
  Tormenta (com a ressalva da Afinidade); consumo de `attributeSwap` em
  `skillModifiers` e `maxPv`.
- **Dados:** 6 poderes passivos de `tormenta.ts` com escala real; 4 poderes
  com `attributeSwap` real (Acrobático, Compreender os Ermos, Fé Guerreira,
  Dom da Esperança); 4 poderes com `critModifier`/`maneuverBonus` real
  (Ataque Preciso, Tradição de Lin-Wu, Arsenal das Profundezas, Derrubar/
  Desarmar/Quebrar Aprimorado); 6 poderes concedidos com `spell` real em vez
  de flag; descrição de Truque de Mágica corrigida.
- **Testes:** 5 novos em `character.test.ts` cobrindo escalonamento Tormenta,
  penalidade de Carisma (com e sem Afinidade) e `attributeSwap`
  (perícia e PV). Suíte completa: 298 testes, `tsc --noEmit` limpo.
- **Achados novos durante o trabalho** (viraram P2/P3 acima, não P0/P1):
  falta um catálogo de magias divinas (#12); `Power` precisa dos mesmos
  campos de ativação (`pmCost`/`type`) que `AbilityDef` já tem para os
  poderes ativos funcionarem de verdade (#13).


---

## Sessão "poderes aplicados de verdade nas fichas"

Motivada por um relato concreto: **Atlético não dava nem os +3m de
deslocamento nem o +2 em Atletismo**. A investigação achou quatro furos
independentes entre "o poder tem Grant" e "o número aparece na ficha".

### 1. Deslocamento não existia na ficha — RESOLVIDO
Dois bugs empilhados. (a) `movement` era resolvido pela regra "vale o maior":
os +3m do Atlético eram comparados com os 9m da raça e sumiam. O grant ganhou
`kind: "base" | "bonus"` (default `base`, então nenhum dado antigo mudou de
sentido) e o resolvedor passou a guardar `{ value (maior base), bonus (soma) }`.
(b) Nada lia `ResolvedGrants.movement`: a ficha mostrava `stats.speed`, fixo em
9m no `character-calculator`. `DerivedCharacter` ganhou `displacement`
(base + bônus − redução por armadura pesada/sobrecarga, com `ignoreLoadPenalty`
do Anão respeitado) e o card "Velocidade" virou "Deslocamento", com a conta
detalhada embaixo e os modos alternativos (voo/natação/escalada) ao lado.
Base por tamanho (9m Médio/Grande, 6m Pequeno/Minúsculo) quando nenhuma fonte
declara. Coberto por `engine/movement.test.ts`.

### 2. Escolha feita na ficha salva não era persistida — RESOLVIDO
O poder escolhido no level-up (`PendingChoicesDrawer`) só ia para a store: no
recarregamento, `hydrateFromDb` sobrescrevia `resolvedChoices` com a cópia do
banco e o poder — com todos os grants — sumia, voltando a aparecer como escolha
pendente. A store ganhou `isPersisted` e o drawer grava a escolha pelo PATCH que
já existia (`lib/character/persistChoices.ts`).

### 3. Poder ATIVO não tinha como ser ligado — RESOLVIDO (o item #13 do P3, em parte)
`Power.activation` já existia e o motor já represava os grants, mas a UI de
toggles (`FloatingRollDock`) só enumerava `ABILITY_DEFS`. Os seis poderes
ativos do catálogo (Mira Apurada, En Garde, Touché, Investida Destruidora,
Chave, Vindicação) eram inertes na prática. A busca virou
`lib/ui/activeAbilities.ts`, que consulta os dois catálogos. Falta ainda dar
`pmCost`/duração a `Power` — por isso os poderes "gasta 1 PM por uma rodada"
continuam na allowlist do check.

### 4. Poderes com `grants: []` que prometiam número — RESOLVIDO (subset)
Vários poderes de origem e de classe não emitiam nada: escolher Punguista,
Detetive, Esse Cheiro, Mochileiro, Guarda Experiente… não mexia em nenhum
número. Fechados com o vocabulário existente mais três acréscimos pequenos:
`carryCapacity` (limite de carga em espaços), a manobra `agarrar` e o coringa
`ALL_SKILLS` (`"*"`) em `skillBonus`, para "+2 em testes de perícia" sem dizer
qual. Bônus dependentes de contexto viraram `conditional` com chaves
situacionais novas (`vs-magia`, `vs-encantamento`, `vs-armadilhas`,
`teste-estendido`, `pilotando-veiculo`, `com-torcida`…), que a ficha já sabia
mostrar como linha marcável na rolagem.

Dois consertos de pipeline saíram junto: `skillBonus` vindo de um `conditional`
intrínseco era descartado no cálculo de `skillModifiers`, e um bônus situacional
composto só de `skillBonus` somava 0 e era filtrado antes de chegar à ficha
(era o caso do subterrâneo do Anão).

### 5. "Com a arma preferida da sua divindade" — RESOLVIDO
Segundo relato da mesma família: Arma Sagrada (Paladino) devia transformar o
dado do Golpe Divino em d12 quando o ataque usa a arma preferida do deus, e não
fazia nada — `grants: []`, como Abençoar Arma (Clérigo). O escopo de arma dos
grants é por NOME exato do catálogo, e o nome só existe depois que o jogador
escolhe o deus, então não havia como escrever o dado.

Duas peças novas:
- **Coringa `DEITY_WEAPON`** aceito em `weaponNames`. O resolvedor troca pelo
  nome real (`ResolveContext.deityWeapons`, alimentado por
  `engine/devotion.ts::deityWeapons`, que casa `Divindade.armaPreferida` com o
  catálogo ignorando caixa e acento). Os três casos-limite do panteão saem de
  graça: Lena e Marah ("não há" arma) resolvem para lista vazia e o efeito não
  casa com arma nenhuma — que é exatamente a exceção que o pré-requisito do
  livro faz; Nimb ("nenhuma e todas") vira escopo sem restrição de nome.
- **Grant `damageDiceUpgrade`** (`abilityId`, `die`, escopo de arma): troca o
  DADO dos `damageDice` concedidos por outra habilidade, mantendo a quantidade
  (3d8 → 3d12). Para saber de quem é cada dado, `damageDiceBonuses` passou a
  carregar `source` (a habilidade que o concedeu, carimbada na expansão
  recursiva). Sem isso, "aumenta o dado para d12" atingiria também o 1d8 da
  Vindicação do mesmo paladino.

Abençoar Arma virou ATIVA (custa 3 PM e uma ação) com `damageStep` +1 e
Sabedoria em ataque/dano na arma do deus. A proficiência com a arma continua
sem grant: `proficiency` é por id de proficiência, não por arma nomeada.

### 6. Requisitos invisíveis, repetição quebrada e poderes que ensinam magia — RESOLVIDO

**Requisitos.** O card travado dizia só "pré-requisitos não cumpridos", sem
contar quais — para saber, o jogador tinha que abrir o livro.
`describePrerequisite` (em `utils/prerequisites.ts`) vira a fonte única do
texto: cobre as 11 variantes de `Prerequisite` e cita poder, perícia,
proficiência e divindade pelo NOME, não pelo id. O card agora mostra os
requisitos SEMPRE que existirem (não só quando travam) e o motivo do
travamento lista exatamente o que falta ("falta: Força 2+").

**Repetição.** `classe-aumento-de-atributo` é repetível, mas a escolha interna
dele tinha `choiceId` FIXO: pegar o poder no 4º e no 8º nível gravava as duas
na mesma chave e a segunda sobrescrevia a primeira — o jogador ficava com um
+1 só. O resolvedor passou a dar NAMESPACE às escolhas aninhadas de um poder
repetível, usando o choiceId em que ele foi adquirido
(`classe-poder-nivel-4/classe-aumento-atributo`). Poder não repetível mantém a
chave crua, então nenhum dado salvo existente muda de significado. Mesmo bug
atingia Especialização em Arma. Quatro poderes que o livro deixa repetir
(Foco em Perícia, Treinamento em Perícia, Foco em Magia, Herança) também não
tinham o marcador `repeatable` — o picker os travava como "já adquirido".

**Poderes que ensinam magia.** Orar (Paladino), Truque Mágico (Ladino), os dois
Conhecimento Mágico, Aumentar Repertório, Segredos da Natureza e os quatro
Aspectos do Druida tinham `grants: []`. Agora emitem um `choice` de magia. Duas
extensões pequenas de vocabulário: `EntityQuery{entity:"spell"}` ganhou
`upToMaxCircle` ("qualquer círculo que você possa lançar", cortado pelo
`maxCircle` do personagem, que passou a ser calculado ANTES da resolução) e
`divine`, para a magia resultante contar como divina.

E o elo que faltava na ficha: `ResolvedGrants.grantedSpells` era coletado e
**nunca exibido**. Um paladino com Orar — e qualquer devoto com magia de dom —
via "esta classe não conjura magias". O bloco de Magias agora lista as magias
concedidas (marcadas como tal, fora do orçamento da classe) e o dock deixa
rolá-las mesmo em classe sem conjuração.

Ressalva registrada em comentário: Aumentar Repertório e Segredos da Natureza
não filtram pelas ESCOLAS conhecidas — a escolha de escolas é de criação e o
resolvedor de query ainda não recebe esse filtro.

### 7. Leva Heróis de Arton: raça, combate, arcanista, bucaneiro e ladino

**Categoria nova: poderes de RAÇA.** O livro os define como poderes gerais cujo
pré-requisito é pertencer a uma raça. Viraram `PowerCategory "race"` (badge
própria no picker, mas dentro de `GENERAL_POWER_CATEGORIES`, então aparecem no
poder de nível e em toda troca por "poder geral") mais um `Prerequisite` novo,
`race`, que casa por slug de `RACE_GRANTS`. O slug da raça-mãe cobre as
sublinhagens: "suraggel" vale para aggelus e sulfure, e uma sublinhagem
específica ("suraggel aggelus", da Criança da Luz) não vale para a outra. Raças
do livro que o app ainda não tem (Gnoll, Orc, Nagah…) ficam listadas: o
pré-requisito simplesmente não é cumprido hoje e passa a valer sozinho quando a
raça existir.

**Pré-requisito novo: `spellKnown`.** Contramágica Aprimorada exige a MAGIA
Dissipar Magia, que estava modelada como `power` — nunca cumprida, então o poder
(e Contramágica Superior, que depende dele) era impossível de escolher. O
validador agora recebe as magias conhecidas (classe + concedidas).

**Poderes com pré-requisito impossível** (mesma família do achado acima, todos
apontando para ids que não existem no catálogo): Brado Assustador (bárbaro,
exigia "barbaro-medo") e Montaria Corajosa (cavaleiro, exigia a habilidade
Montaria, ausente do catálogo de classe). Os dois estavam permanentemente
travados. Um teste de catálogo passa a falhar se qualquer pré-requisito voltar
a apontar para um id que não resolve para nome.

**Dois consertos de UI que apareceram no caminho:**
- `activeTogglesFor` só olhava o TOPO dos grants: uma ativa cujo efeito está
  dentro de um `conditional` (Camuflagem Mimética) não ganhava chip e ficava
  inligável. A varredura passou a ser recursiva.
- Bônus situacional composto só de DADOS ("+1d10 vs. alvo Grande", do Matador
  de Monstros) somava 0 e era filtrado antes de chegar à ficha. `describeGrant`
  passou a descrever `damageDice` e o filtro passou a olhar o rótulo.

O check `npm run check:poderes` também ficou mais preciso: "+1 em Sabedoria" é
ATRIBUTO, não perícia, e antes caía na regra de `skillBonus` — todo poder que
sobe atributo dava falso positivo.

### 8. Segunda leva Heróis de Arton: bárbaro, cavaleiro, clérigo, caçador e bardo

Mais ~100 poderes (catálogo de 576 → 676). Passivo numérico virou Grant real
(Armas da Cavalaria, Grão-Mestre, Herói do Povo, Lanceiro, Acólito Escudeiro,
Impiedoso, Fúria Bestial…); ativo e de rodada ficou como flag.

Duas famílias novas de poder — **Paixões** (cavaleiro) e **Posturas de
Combate** — entraram como poderes normais: a Paixão custa um teste de Carisma
por aventura e a Postura é ativa e sustentada, então nenhuma das duas tem
mecânica de grant além dos números que a postura concede enquanto ligada.

`Prerequisite.spellKnown` (criado na leva anterior) já pagou: Bênção de Batalha
e Égide da Fé exigem MAGIAS, não poderes.

**Poder ativo sem grant nenhum** virou erro de teste: Sequência Blindada estava
marcada `activation:"active"` com `grants: []`, o que geraria um toggle que não
liga coisa alguma. O teste `activeAbilities` já cobria isso e pegou na hora.

Ficaram de fora, por falta de conteúdo no projeto: os poderes que exigem
Canalizar Energia, Explorador, Armadilheiro, Profanar e Consagrar (habilidades/
poderes ausentes do catálogo — o pré-requisito foi omitido com `ponytail` em vez
de apontar para um id inexistente, que travaria o poder para sempre), a magia
Mapear (totem do Falcão em Espiritualista), Conjurar Armadilhas (lista do Elo
com a Natureza Maior) e o poder **Triunfo do Amor** do bardo, cujo texto não
veio no documento.

### 9. Terceira leva Heróis de Arton: druida, guerreiro, paladino, lutador e inventor

Mais ~105 poderes (catálogo de 676 → 781). O `Prerequisite.devotion`, que já
existia para poderes concedidos, passou a gatear os poderes de druida por deus
("druida de Tenebra" → `{ type:"devotion", deities:["tenebra"] }`).

Passaram a valer de verdade na ficha: Defesa Estratégica (`defense` com
`attrCappedByLevel`, que já existia e não tinha consumidor), Soldado de
Infantaria (+3m com `movement kind:"bonus"` e +6 espaços com `carryCapacity`),
Xamã Místico (+1 PM por nível), Executor (dado extra escalado por nível numa
linha situacional), Análise Tática, Velho de Guerra, Manto de Batalha e
Julgamento: Redenção (magias divinas de verdade), Paladino do Reino e Cavaleiro
Sagrado (escolha de poder da outra classe via query), Gênio Inovador (duas
perícias que passam a usar Inteligência via `attributeSwap`).

Os sete efeitos novos de **Golpe Pessoal** não viraram poderes: são modificadores
do poder existente, então entraram na descrição dele.

**Terceiro conserto de UI achado pelo teste de guarda:** uma ativa cujo único
grant é `attributeChoice` (Força da Natureza, +4 num atributo à escolha) não
tinha superfície de toggle. A aba de Perícias passou a aceitar as famílias
`attribute`/`attributeChoice` — é onde o jogador vê o efeito de um atributo
subir.

Continuam sem pré-requisito por falta de conteúdo no catálogo (omitidos com
`ponytail`, nunca apontando para id inexistente): Durão, Égide Sagrada, Montaria
Sagrada, Encontrar Fraqueza. "Druida de Arton" também ficou sem gate — Arton não
é um deus do panteão.

### Guarda contra regressão
`npm run check:poderes` (`scripts/check-power-grants.ts`) falha quando um poder
promete um número no texto (perícia, deslocamento, Defesa, redução de dano,
espaços) sem emitir o Grant correspondente; quando cita a "arma preferida da
divindade" sem escopar pelo coringa `DEITY_WEAPON`; e quando diz que o
personagem "aprende uma magia" sem um `choice` de magia por trás. As lacunas aceitas ficam em
`scripts/power-grant-gaps.allow.ts`, cada uma com o motivo; entrada podre
(poder renomeado ou lacuna já fechada) também derruba o check, para a lista
encolher sozinha.

---

## 4ª leva de Heróis de Arton — destino, magia, Tormenta e nobre

53 poderes novos: **13 de Destino**, **14 de Magia**, **6 da Tormenta** e
**20 de Nobre**. O catálogo foi de 781 para 834 poderes.

`poderesraca.md` desta leva é o MESMO capítulo já implementado em
`src/lib/data/powers/race.ts` (os 77 poderes de raça da 1ª leva) — conferido
nome a nome; não foi reimplementado.

### Três extensões de motor que a leva exigiu

**1. `Scaled` ganhou a forma `byLevel`.** Herói dos Sete Instrumentos dá +1, que
vira +2 no 7º nível e +3 no 15º — não é linear por nível (`porNivel`) nem por
patamar (`porPatamar`). `{ byLevel: [{min,value}…] }` resolve pela maior faixa
já alcançada, e serve para todo o padrão "no Xº nível aumenta para Y".

**2. `skillBonus` ganhou `onlyUntrained`.** O coringa `ALL_SKILLS` somava em
TODAS as perícias; o poder promete bônus só nas **não treinadas**. O valor
agora vai num acumulador próprio (`ResolvedGrants.skillBonusUntrained`) porque
só o pipeline sabe quem é treinado — o resolvedor não.

**3. Pré-requisito de atributo ganhou `max`.** Repulsivo pede "Car –1 ou
menor": um requisito INVERTIDO, que o tipo só sabia expressar como piso. Sem
isso o poder ficaria sem trava nenhuma. O card mostra "Carisma -1 ou menor".

### O que virou número de verdade
Andarilho Urbano (+2 Defesa/Enganação/Investigação como linha **situacional**
`em-cidade`, não bônus fixo), Pose Assustadora (+2 Intimidação), Herói dos Sete
Instrumentos (o coringa restrito acima), Grandão (+5 espaços), Bolsões Insanos
(2 espaços + 1 por outro poder da Tormenta, mais +5 de Ladinagem situacional em
`ocultando-itens`), Carapaça Corrompida (RD `geral` 1, +1 a cada dois outros
poderes da Tormenta), Simetria Radial (+5 contra agarrar via `maneuverBonus`),
Barreira Mística (+4 na Defesa, **ativo**) e Líder Enérgico (Carisma somado em
Iniciativa).

### Quarto conserto de UI achado pelo teste de guarda
Barreira Mística é o primeiro poder ativo cujo único grant é `defense` — e
nenhum painel de toggle aceitava essa família, então ele seria escolhido e
ficaria inligável para sempre (mesmo defeito de Camuflagem Mimética e Força da
Natureza). O drawer de combate passou a aceitar `defense`/`resistance`.

Na mesma passada, as três famílias de toggle saíram do componente para
`lib/ui/activeAbilities.ts` (`COMBAT_TOGGLE_GRANTS`, `SKILL_TOGGLE_GRANTS`,
`HEAL_TOGGLE_GRANTS`, e a união `ALL_TOGGLE_GRANTS`). O teste de
alcançabilidade estava usando um conjunto MAIOR do que a UI expunha — ou seja,
passava enquanto o poder continuava inligável. Agora os dois leem a mesma
fonte.

### Novo invariante testado: nenhum requisito exibe id cru
`describePrerequisites` é a prova de que o id de um pré-requisito é conhecido:
se ele não estiver em `POWER_BY_ID`, em `ABILITY_DEFS` nem entre as opções
sintéticas de escolha (`arcanista-caminho:mago`), o card mostra o id pelado
**e** o requisito é impossível de cumprir — exatamente o defeito original de
"requisitos não atingidos" sem dizer do quê. O teste varre o catálogo inteiro.

### Continuam sem pré-requisito por falta de conteúdo
A classe Nobre só declara as habilidades de 1º nível, então **Título**,
**Estratégista**, **Jogo da Corte**, **Gritar Ordens** e **Palavras Afiadas**
não existem no catálogo. Agente de Elite, Insuflar Investida e Protocolo
Impecável ficaram sem esses requisitos (com `ponytail`), mantendo os de nível e
perícia — um requisito impossível deixaria o poder inescolhível para sempre.

Impostor e Especialização em Magia cobram Foco em Perícia / Foco em Magia, mas
não a PERÍCIA ou MAGIA escolhida dentro deles: a escolha vive em
`resolvedChoices`, fora do `ValidatorContext`.

Os seis **Aprimoramentos** de magia (Explosão Fulgente, Gênese Elemental, Magia
Dividida, Miasma Tóxico, Prisão Gélida, Trovão Retumbante) seguem o mesmo teto
de Magia Acelerada/Ampliada/Discreta: modificam a magia no momento de lançar,
pagando PM extra — mecânica de execução, sem grant persistente.

---

## 5ª leva de Heróis de Arton — poderes de grupo

`poderescombate.md` desta leva é o MESMO capítulo já implementado em
`src/lib/data/powers/combat.ts` na 1ª leva — conferido nome a nome (25 de 25);
não foi reimplementado.

`poderesgrupo.md` é novo: **20 poderes de grupo**, em `data/powers/group.ts`.
O catálogo foi de 834 para 854 poderes.

### Categoria nova: `group`
Poderes de grupo são poderes GERAIS com uma trava própria — "só funcionam se
houver outro personagem com o mesmo poder na cena" —, então recebem
`PowerCategory: "group"`, entram em `GENERAL_POWER_CATEGORIES` e ganham badge
"Grupo" no picker, exatamente como `race` na 1ª leva.

### O teto desta categoria é ESTRUTURAL, não falta de vocabulário
A ficha conhece **um** personagem. Quantos aliados têm o mesmo poder (Bote
Coletivo: "bônus igual ao número de aliados com este poder"), qual o maior
valor de perícia de Carisma da mesa (Presença Luminosa), quantos PV somados o
grupo tem (Espírito de União) — nada disso está ao alcance de uma ficha
individual. Não é um Grant faltando: é um dado que não existe neste app.

Por isso a categoria inteira usa a condição situacional nova
**`aliado-com-o-mesmo-poder`** ("com um aliado que tenha o mesmo poder"). Em vez
de somar um número errado ou não mostrar nada, a ficha exibe a linha com a
trava — que é justamente o que o jogador precisa lembrar. Um teste varre os 20
poderes e falha se algum deles somar fixo em vez de virar linha situacional.

### A exceção: Parede de Escudos
Único da categoria com número FIXO (+5 na Defesa e RD 5). As duas condições que
a ficha realmente sabe conferir viram mecânica de verdade: `activation:
"active"` (custa a ação de movimento para formar a parede) mais um conditional
`empunhando-escudo`. Testado nas quatro combinações — com/sem escudo ×
ligado/desligado.

### Pré-requisitos
Abrir a Guarda (Luta **ou** Pontaria) usa `skillAnyOf`; Exército de Um Grupo Só
e Bote Coletivo usam `skill`; Uma Mão Lava a Outra aponta para Mão Amiga. Para
Espírito de União ("Exército de Um Grupo Só, outro poder de grupo"), o `power`
cobre o primeiro e um `categoryCount` de 2 cobre o segundo — `acquiredPowerIds`
não inclui o poder sendo validado, então "2 outros poderes de grupo" é
exatamente Exército mais um.

---

## Deuses de Arton — 75 poderes concedidos

Primeira leva de um suplemento NOVO no catálogo de devoção. Os 20 deuses
maiores passaram de 4 para 8–9 poderes concedidos cada.

### A etiqueta
`GrantedPower.supplementSource` segue a convenção que já existia em
`Race`/`ClassDef`/`OriginDef`: **ausente = Livro Básico**, presente = nome do
suplemento (ver `lib/entitlements.ts`, `CORE_BOOK`). O card do picker de
devoção mostra a etiqueta no lugar do genérico "Poder", então o jogador vê de
qual livro veio cada poder numa lista que agora tem o dobro do tamanho.
"Deuses de Arton" entrou em `DEV_UNLOCKED_BOOKS` junto de Heróis de Arton —
liberado enquanto o suplemento está em dev.

### Ativos com números de verdade
Seis poderes custam PM e entregam número. Em vez de virarem flag, seguem o
padrão que já existia para Fúria Divina e Sangue de Ferro: o `GrantedPower`
emite `{ type:"ability" }` e o efeito mora em `data/abilities.ts` como
`type:"active"` + `pmCost`. Assim os números só entram na ficha com o toggle
ligado — que é exatamente o que "gaste 2 PM" quer dizer.

Armadura de Ossos (+2 Defesa, +2 Intimidação, RD corte/frio/trevas 5), Pilar
de Heredrimm (+2 Defesa, RD 5), Barreira de Coral (+5 Defesa), Imolação
Sagrada (+1d6 corpo a corpo), Adaga Noturna (+1d6 em arma de perfuração) e
Espírito Animal (a arma natural).

### Grupos de arma por TIPO DE DANO
Adaga Noturna vale em "arma de perfuração" — um escopo que o motor não sabia
expressar. Como o tipo já está registrado na string de dano de cada item
(`"1d4 perf"`, `"1d8 cort"`, `"1d6 cont"`, e o duplo `"cont/perf"`), os grupos
`dano-perfuracao`, `dano-corte` e `dano-impacto` entraram como DERIVADOS em
`weaponBonuses.ts` — fato calculado, não um `groups` novo para manter em 60
itens. Serve para Corte Lacerante, Estocada Pungente e Pancada Estonteante
quando essas mecânicas ganharem vocabulário.

### O que virou número passivo
Dom da Vontade (+2 Vontade), Perceber Farsas (+5 Intuição), Terror Profundo
(+2 Intimidação), Dom da Furtividade (+Sab em Furtividade), Jurista Divino
(Nobreza passa a usar Sabedoria) e Navegador Sagrado (Pilotagem idem, via
`attributeSwap`), Mordida de Víbora (`naturalWeapon`), Quebrar Encanto
(`maneuverBonus`), Armas da Destruição (+1 dano e +1 no multiplicador de
crítico), Armas da Selvageria (+2 dano em armas naturais) e Biblioteca Divina
(a primeira perícia treinada, via `choice`).

Os quatro poderes que ensinam magia — Palavra de Poder (Comando), Trilha
Desimpedida (Caminhos da Natureza), Chamado Monstruoso (Conjurar Monstro) e
Manto Ardiloso (Disfarce Ilusório) — emitem `spell` de verdade: as quatro
magias existem no catálogo divino.

Duas condições situacionais novas: `alvo-da-tormenta` (Mediador da Tempestade,
+5 Diplomacia/Intuição) e `lutando-em-desvantagem` (Convicção Ambiciosa, +2 em
perícias).

### Lacunas honestas desta leva
**Parceiros** (Companheiro Celeste, Companheiro Silvestre, Égide dos Mares,
Familiar Elemental) e **buffs em aliados** (Cancioneiro da Esperança, Ushultt)
esbarram no mesmo teto dos poderes de grupo: a ficha modela um personagem.

**Imunidade** (Abraço da Fênix a fogo, Perceber Farsas a ilusão) não é redução
de dano — modelar como `resistance` com número alto mentiria na ficha, que
mostraria "RD 20". Mesma lacuna já aceita em Coragem Total.

**Auras** (Resplendor Divino, Mar Revolto, Exaltar Honra, O Sol que nos
Aquece) reduzem custo ou aplicam penalidade dentro de um raio;
`pmCostReduction` é do próprio personagem e não conhece escopo espacial.

**Itens temporários** (A Ferramenta Certa, Corromper Equipamento, Ferramentas
da Guerra): `item`/`itemChoice` colocam a coisa no inventário para sempre.

Andarilho Carregado quer trocar Força por Sabedoria no **limite de carga** —
`attributeSwap` só cobre perícia e PV; o limite lê Força direto no pipeline.
Golpe Semântico e Jurista Divino querem substituir uma **perícia por outra**,
o que também não tem grant (attributeSwap troca o atributo, não a perícia).

Cada um desses tem uma `AbilityDef` própria com nome e texto do livro — sem
ela o `{ type:"ability" }` não resolveria nada e o card ficaria sem nome (é o
que `engine/abilityLinks.test.ts` cobra).

