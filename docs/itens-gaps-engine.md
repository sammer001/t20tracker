# Itens — catalogação completa (armas, armaduras, itens gerais) e gaps do engine

Contexto: o usuário anexou os 3 arquivos do Capítulo 6 — Equipamento (`02-armas.md`, `03-armaduras-escudos.md`, `04-itens-gerais.md`) e pediu para cadastrar todos os itens do livro em `src/lib/constants/items.ts`, verificar o que estava faltando/divergente no código já existente, e gerar este MD com os pontos a corrigir.

## O que foi feito

- **`BASE_ITEMS` passou de ~26 para 188 entradas.** Adicionadas todas as armas (13 simples + 17 marciais + 7 exóticas + 2 de fogo + 4 munições = 43), todas as armaduras e escudos (10 armaduras + 2 escudos = 12), e praticamente todos os itens gerais das 9 subcategorias do livro (equipamento de aventura, ferramentas, vestuário, esotéricos, alquímicos [preparados/catalisadores/venenos], alimentação, animais, veículos, serviços) — ver detalhes de escopo por seção abaixo.
- **`itemTraits.ts` ganhou 4 traits novos**: `adaptavel` (Adaptável), `alongada` (Alongada), `desbalanceada` (Desbalanceada), `dupla` (Dupla) — as habilidades de arma do livro que ainda não existiam no dicionário. `finesse`/"Ágil" já cobria a habilidade Ágil do livro (usar DES em vez de FOR), não precisou de trait nova.
- **Corrigidas entradas já existentes cujos valores divergiam do livro** (nomes preservados — todas são referenciadas por string em `Class.initialEquipment`/`origins.ts`/`startingKit.ts`, então só os *valores* foram trocados):
  - **Espada Longa**: era `1d8/1d10 cort` com trait `versatil` — o livro diz que Espada Longa é uma arma simples de uma mão, `1d8 cort`, sem versátil (esse stat block pertence à Espada Bastarda, arma exótica, agora cadastrada separadamente).
  - **Adaga, Espada Curta, Maça, Arco Curto**: preços e/ou tipo de dano ajustados para bater com o livro (ex.: Espada Curta causa perfuração no livro, não corte).
  - **Armadura de Couro, Couro Batido, Gibão de Peles, Brunea, Cota de Malha**: `defenseBonus`/`armorPenalty` estavam com valores "chutados" (marcados `// TODO: confirmar valores do livro`) — todos corrigidos. Destaque: Gibão de Peles tinha `+1/-0` e o livro diz `+4/-3`; Cota de Malha tinha `+5/-5` e o livro diz `+6/-2`.
  - **Escudo Leve**: tinha `+2 Defesa/-1 penalidade` — esses números pertencem ao Escudo *Pesado* no livro; o Escudo Leve real é `+1/-1`. Corrigido, e o Escudo Pesado (que não existia no código) foi adicionado.
  - **Traje de Viajante**: preço estava `1 TO`, livro diz `T$ 10` → corrigido para `10 TO`.
- **Itens que já existiam mas não são do livro foram mantidos como estão** (não fazem parte do catálogo oficial, mas são referenciados por nome em `Class.initialEquipment`/`classAbilities.ts`; renomeá-los quebraria essas referências) — cada um recebeu um comentário `// NOTA:` no código apontando isso:
  - **Faca** (arma simples 1d4 perf) — não existe no livro; a Adaga já cobre esse papel.
  - **Machado Grande** (2d6 cort, duas-maos) — não existe no livro; mistura características de Machado de Guerra (1d12, x3) sem ser nenhum dos dois.
  - **Cajado** (arma, 1d6/1d8 cont versátil) — não existe no livro como arma; o livro tem "Bordão" (1d6/1d6, dupla) como arma e "Cajado Arcano" (esotérico, T$ 1.000) como item mágico distinto — ambos cadastrados separadamente agora.
  - **Couro Reforçado** (armadura, +3/-1) — não existe no livro; fica entre Couro Batido e Gibão de Peles.
  - **Vestes de Mago** (armor, +0/+0) — não existe no livro; o livro tem "Robe de Mago" (vestuário, +1 Misticismo), cadastrado como item separado.
  - **Flechas (20)** (T$ 2) — duplicata legada da munição "Flechas" do livro (T$ 1), agora também cadastrada corretamente. Ambas coexistem hoje sob chaves diferentes.
- **Verificado**: `npx tsc --noEmit` limpo, `npx vitest run` → 333/333 passando (30 suítes), 188 chaves únicas em `BASE_ITEMS` (sem colisão).

## Erros/inconsistências encontradas — RESOLVIDAS num pedido seguinte

1. ~~Colisão de nomes com `companions.ts`~~ **RESOLVIDO.** Cão de Caça, Cavalo, Cavalo de Guerra, Pônei, Trobo (que colidiam) e Pônei de Guerra (novo, não colidia) foram todos **movidos para `companions.ts`**, que é o dono desse domínio — preço e descrição atualizados com os valores do livro, mantendo os `grants` mecânicos (movimento/perícia por montaria) já existentes lá, que não vêm do livro mas são um design pré-existente não mexido nesta correção. As 6 entradas duplicadas foram removidas de `items.ts` (só ficaram lá Alforjes/Estábulo, que não são parceiros).
2. ~~`Pônei de Guerra` não é oferecido em nenhum fluxo de criação~~ **Não é bug.** Confirmado com o usuário: é uma montaria comprável (Riqueza & Serviços), não recebível via grant/escolha de origem/classe — não precisa aparecer em nenhum picker de "escolha uma montaria".

## Pendências de engine — RESOLVIDAS num pedido seguinte

3. ~~`item.grants` não é consumido~~ **Falso-positivo, já corrigido no texto do relatório original acima.**
4. ~~Slot `"body"` compartilhado entre Armadura e Vestuário~~ **Decisão do usuário: não precisa de slot separado — mantido como está de propósito.** Vestuário e armadura devem mesmo disputar o mesmo slot `"body"` (mutuamente exclusivos); não é um bug a corrigir.
5. ~~`weaponCategory` só aceita `"simples"|"marcial"`~~ **RESOLVIDO.** `CreationItemDef.weaponCategory` (e `EntityQuery`'s `weaponCategory` em `types/grants.ts`) agora aceitam `"simples"|"marcial"|"exotica"|"fogo"`. As 7 armas exóticas e as 2 de fogo trocaram o workaround `tags:["exotica"]`/`tags:["arma-de-fogo"]` pelo campo `weaponCategory` de verdade. **Ainda falta** (fora de escopo deste pedido): nenhum código de proficiência/penalidade (–5 por não-proficiência) checa essas duas categorias novas ainda — só a leitura do dado ficou pronta. `origins.ts` também tem um TODO atualizado: a origem Forasteiro ainda concede "Uma arma exótica" como string abstrata (mesmo bug já corrigido para a origem "guarda"), agora resolvível com `query:{entity:"item",category:["weapon"],weaponCategory:"exotica"}", mas não fiz essa correção de conteúdo por não ter sido pedida.
6. **Alquímicos/consumíveis sem mecânica de uso** — usuário confirmou: modelar depois, sem ação nesta rodada.
9. **Serviços forçados no schema de item** — usuário confirmou: modelar depois, sem ação nesta rodada.
10. **Sem mecânica de consumo/munição** — mesma decisão do usuário (modelar depois); mantido apenas como registro.
11. ~~Cajado Arcano não ocupava as duas mãos de verdade~~ **RESOLVIDO.** Adicionado o trait `duas-maos` ao item (além de `foco`) — como `equipItem` no `character-store.ts` já força `mainHandGrip:"2H"` e libera a mão secundária para QUALQUER item de `mainHand` com esse trait, o Cajado Arcano agora bloqueia a offHand mecanicamente, igual a uma arma de duas mãos, sem precisar de lógica nova.

## Correção adicional feita nesta rodada (bug achado pelo usuário, fora da lista original)

12. **Slot de escudo próprio removido.** O modelo antigo tinha um slot `"shield"` dedicado (independente da mão secundária), o que permitia equipar simultaneamente uma arma de uma mão (mainHand) + uma arma leve/foco (offHand) + um escudo (shield) — três itens para duas mãos, o que não é praticável. `EquipSlot` perdeu o membro `"shield"`; escudos (Escudo Leve/Pesado) agora usam `equipSlot:"offHand"` e só cabem ali (junto de armas leves e focos — mutuamente exclusivos, só um item por vez na mão secundária). Ajustado em `items.ts` (tipo + os 2 itens), `EquipmentSheet.tsx` (grid/aceitação/bloqueio), `character-store.ts` (trava de ocupação da mão secundária), `character.ts` e `useCharacterStats.ts` (Defesa do escudo agora lida a partir de `equippedItems.offHand` quando `category==="shield"`), e a página dev `char-sheet-new`.

## Não fazia parte deste pedido (fora de escopo, registrado por transparência)

- Nenhuma mudança em `queryResolver.ts`, `grants.ts` (além da tipagem de `weaponCategory`) ou `conditions.ts`.
- **Verificação**: `npx tsc --noEmit` limpo e `npx vitest run` → 335/335 passando após todas as correções acima. Não foi possível verificar visualmente no navegador nesta sessão (o dev server não conseguiu abrir uma porta acessível no ambiente — falha de infraestrutura, não do código); recomendo um teste manual rápido no paper-doll (equipar Escudo Leve + arma de uma mão + tentar equipar algo mais na mão secundária, e equipar Cajado Arcano) antes de dar como definitivamente validado.

---

# Rodada seguinte — expansão "Novos Equipamentos" (armas + armaduras/escudos)

Contexto: o usuário anexou `01-armas.md` e `02-armaduras-escudos.md` (capítulos
de equipamento novo) e pediu para cadastrar os itens, junto com a rolagem de
tibares.

## O que foi cadastrado

- **39 armas novas** em `BASE_ITEMS`: simples (Bastão Lúdico, Besta de Mão),
  marciais (Adaga Oposta, Agulha de Ahlen, Cinquedea, Dirk, Martelo Leve,
  Espada Larga, Espadim, Maça-Estrela, Serrilheira, Bico de Corvo,
  Desmontador, Espada de Execução, Lança de Justa, Malho, Martelo Longo,
  Tan-Korak, Tai-Tai, Arco Montado, Besta Dupla), exóticas (Kimbata,
  Clava-Grão, Espada Canora, Espada-Gadanho, Khopesh, Lança de Falange,
  Machado de Haste, Rapieira, Marrão, Montante Cinético, Boleadeira, Chakram,
  Arco de Guerra, Balestra, Besta de Repetição) e de fogo (Garrucha, Canhão
  Portátil, Sifão Cáustico).
- **5 munições novas**: Bola de Ferro, Flechas Assobiadoras, Flechas de Caça,
  Flechas Pesadas, Virotes Pesados.
- **14 proteções novas**: 5 armaduras leves (Armadura Sensual, Armadura de
  Folhas, Armadura de Engenhoqueiro Goblin, Cota de Moedas, Colete Fora da
  Lei), 5 pesadas (Brigantina, Armadura de Chumbo, Armadura de Justa,
  Armadura de Hussardo Alado, Armadura de Pedra) e 4 escudos (Broquel, Escudo
  de Vime, Escudo Torre, Sagna).
- **2 traits novas** em `itemTraits.ts`: `ocultavel` (Ocultável) e
  `surpreendente` (Surpreendente) — as duas habilidades de arma que a
  expansão introduz.

Efeito colateral desejado: as armas simples/marciais novas entram
automaticamente nos dropdowns do kit inicial (`weaponsByCategory` filtra o
catálogo) e nas queries de item das origens (que varrem `CREATION_ITEMS` por
preço/categoria).

## Procedência (suplemento)

`CreationItemDef` ganhou `supplementSource?: string` (ausente = Livro Básico,
mesma convenção de `Origin`/`Race`). Os 58 itens acima estão marcados
`HEROIS_DE_ARTON` e a UI avisa a procedência em quatro lugares: selo
`<SupplementBadge>` no card da mochila, no item equipado do paper doll e no
ghost do arraste; `sourceTag` no card do picker (`OptionVM`); e optgroup
próprio no dropdown do kit inicial ("Corpo a corpo · Heróis de Arton"), já que
`<option>` nativa não aceita selo.

**Isso é indicador, não gate.** `entitledBooks()` (lib/entitlements.ts) filtra
raça/classe/deus no servidor via Prisma; o catálogo de itens é estático e roda
no browser, então nada impede escolher um item de suplemento — o jogador só
passa a ver de onde ele vem. Fechar o gate de verdade exige levar o resultado
de `entitledBooks()` até o cliente (ou filtrar `CREATION_ITEMS` num server
component antes de mandar as opções). Fica registrado como pendência 16.

## Decisões que valem registro

- **`azagaias-lancas-tridentes` continua fechado.** Lança de Justa e Lança de
  Falange NÃO entraram nesse grupo: ele existe para um poder que nomeia
  literalmente azagaia, lança e tridente — incluí-las estenderia o bônus do
  poder por conta própria. Travado pelo teste em `weaponGroups.test.ts`.
- **`firearms` cresceu de propósito.** Garrucha, Canhão Portátil e Sifão
  Cáustico entram no grupo: qualquer poder que prometa bônus "com armas de
  fogo" deve alcançá-las. O teste do grupo foi atualizado para a lista nova.
- **Peso em kg é estimativa.** A tabela da expansão só traz espaços; preço,
  dano, crítico, bônus/penalidade e espaços vieram do livro, o kg saiu do
  análogo mais próximo. Todas as entradas novas ficaram
  `completeness: "partial"` (ver `docs/content-gaps.md`).

## Pendências desta rodada

13. **Regra especial de item não vira grant.** A mecânica própria de boa parte
    dos itens novos está só na `description`: dado extra da Cinquedea contra
    alvo desprevenido/flanqueado, vulnerável+sangrando da Serrilheira, teste de
    bloqueio do Broquel, camuflagem do Escudo de Vime, RD/resistência a magia
    da Armadura de Chumbo, bônus contra disparo do Colete Fora da Lei, penalidade
    variável da Armadura de Engenhoqueiro Goblin, meio deslocamento da Armadura
    de Pedra, +2 em manobras (Khopesh/Malho/Tan-Korak/Desmontador). O motor não
    aplica nada disso — o texto aparece na ficha, o número não.
14. **Bônus condicional por tipo de dano/arma não existe no vocabulário de
    grants.** "Contra armas de perfuração o bônus aumenta em +2" (Brigantina,
    Armadura de Justa) e "contra armas de disparo +2" (Colete Fora da Lei)
    precisariam de um grant de Defesa condicionado ao ataque recebido, que hoje
    não existe.
15. **Espaços guardados na armadura (Engenhoqueiro Goblin) não descontam da
    carga.** O item concede 2 (até 10) espaços fora da carga pessoal, ao custo
    de penalidade — parecido com `cargoCapacity` de montaria/veículo, mas em
    item vestido. Não modelado.
16. **Item de suplemento não é filtrado por entitlement.** Só marcado. Ver
    "Procedência (suplemento)" acima.
