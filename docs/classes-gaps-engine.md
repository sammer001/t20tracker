# Classes — bugs e lacunas para fechar a etapa

Levantamento feito cruzando os 14 MDs do livro (`04-classes/01-arcanista.md` … `14-paladino.md`) contra o código. Ordem: bugs corrigidos nesta sessão, depois o que falta, por prioridade.

## O que foi feito

- **`CLASS_ABILITIES`** (`src/lib/constants/classAbilities.ts`) — todas as 14 classes agora têm suas habilidades de 1º nível reais do livro: Bucaneiro (Audácia, Insolência), Caçador (Marca da Presa, Rastreador), Cavaleiro (Código de Honra, Baluarte), Clérigo (Devoto Fiel — chave inteira estava ausente), Druida (+Devoto Fiel, Empatia Selvagem), Inventor (Engenhosidade, Protótipo), Lutador (Briga, Golpe Relâmpago), Nobre (Autoconfiança, Espólio, Orgulho), Paladino (Abençoado, Código do Herói, Golpe Divino), Bardo (+Inspiração, que faltava antes de Magias).
- **`ABILITY_DEFS`** (`src/lib/data/abilities.ts`) — 15 novas entradas de `AbilityDef` para essas habilidades, com `// ponytail:` explicando o que não tem Grant ainda.
- **`src/lib/data/powers/class.ts`** (novo) — catálogo de **"Poder de X"** das 14 classes: ~230 poderes únicos (deduplicados quando texto idêntico entre classes, ex. Aumento de Atributo, Ímpeto, Esgrimista) + ~10 entradas compartilhadas. Wired em `ALL_POWERS`/`POWER_BY_ID` via `powers/index.ts`.
- **`data/classes/clerigo.ts` e `druida.ts`** (catálogo morto) — ganharam os grants de `clerigo-devoto-fiel`/`druida-devoto-fiel`/`empatia-selvagem` só para manter o teste de paridade (`catalog-parity.test.ts`) verde; não afeta o jogo (catálogo morto, ver abaixo).
- `tsc --noEmit` limpo, `vitest run src` 298/298 passando.

## P0 — resolvido nesta sessão

1. **Seed do banco (`prisma/seed.ts`) reescrito com as 14 classes reais do T20.**
   Substituído o array `CLASSES` de 12 entradas genéricas ("Mago" como classe separada, "Monge"/"Patrulheiro" inexistentes no core) por 14 entradas corretas — PV/PM/perícias/proficiências batendo com os MDs do livro e com `getClassDef`/`CLASS_ABILITIES`. `CLASS_PROFICIENCIES` (`src/lib/constants/proficiencies.ts`) também foi expandido de 3 para 14 classes (só Guerreiro/Ladino/Arcanista tinham proficiências reais antes — as outras 11 caíam em `[]`).
   Reseedado o banco local (`npx tsx prisma/seed.ts` com `DATABASE_URL` apontando pro Postgres local) e removidas as 4 linhas obsoletas que sobraram do upsert por nome (`Mago`, `Monge`, `Patrulheiro`, `Clerigo` sem acento — o antigo `Clerigo` teria colidido com o novo `Clérigo` se não fossem strings diferentes). Confirmado 0 personagens referenciando essas linhas antes de apagar.
   **Bug lateral encontrado e corrigido**: `character.ts` calculava `pvPerLevel: def?.pvPerLevel ?? 0` — `def` vem de `getClassDef` (catálogo `data/classes/*`), que só tinha 5 das 14 classes registradas em `CLASS_DEFS` (`index.ts`). Descobri que os outros 9 arquivos (`barbaro.ts`, `bucaneiro.ts`, `cacador.ts`, `cavaleiro.ts`, `inventor.ts`, `ladino.ts`, `lutador.ts`, `nobre.ts`, `paladino.ts`) já existiam no disco, com PV/PM corretos, mas nunca tinham sido importados/registrados em `CLASS_DEFS` — ou seja, PV parava de crescer no nível 2+ para 9 das 14 classes. Registrei todos os 9, e completei os `grantsByLevel[1]` que faltavam (Bucaneiro, Caçador, Cavaleiro, Inventor, Lutador, Nobre, Paladino) para bater com `CLASS_ABILITIES` e manter `catalog-parity.test.ts` verde (28/28 passando, era 10/28 antes).

2. **Level-up básico agora existe na ficha.**
   A ação `updateLevel` do `character-store.ts` só alterava `character.level`, nunca `character.classes[0].classLevel` — e `deriveCharacter` usa `classLevel` (não `character.level`) para escalar PV/PM. Corrigido para sincronizar os dois (assunção mono-classe documentada com `// ponytail:` — multiclasse não tem UI ainda). Adicionado um par de botões +/− no badge de nível do cabeçalho da ficha (`CharacterSheetView.tsx`), então agora dá pra subir/descer de nível e ver PV/PM/perícias recalculando de verdade.
## P1 — resolvido nesta sessão

3. **Escolha de "Poder de X" ao subir de nível.**
   `classGrants(cls, classLevel)` agora recebe o nível da classe e emite, para cada nível de 2 até `classLevel`, um grant `{type:"choice", choiceId:"classe-poder-nivel-N", query:{entity:"power", category:["class","combat","destiny","magic","tormenta"], sourceClasses:[slug]}}`. Isso reaproveita 100% do mecanismo genérico de pending-choices que já existia (`PendingChoicesDrawer` + `resolveChoice` + `resolveEntityQuery`) — nenhum componente novo foi necessário. `collectGrants` ganhou o parâmetro `primaryClassLevel`, passado por `useDerivedCharacter` a partir de `character.classes[0].classLevel`.
   Ao subir de nível agora aparece um "◈ N escolhas pendentes" na ficha, um por nível ganho, listando os poderes daquela classe **e também o catálogo geral inteiro** (nome + descrição do catálogo `class.ts`/`combat.ts`/`destiny.ts`/`magic.ts`/`tormenta.ts`) — escolher um resolve o `choiceId` e cascadeia os `grants` do poder escolhido (quando existem) pelo pipeline normal. A inclusão do pool geral é a regra "Substituindo Poderes de Classe" do livro (ver `classes-novos-problemas.md` #4) — o filtro por `sourceClasses` no `resolveEntityQuery` só restringe poderes que TÊM `sourceClasses`; poderes gerais (sem essa marcação) sempre passam.
   Validação de `Prerequisite` (P1-A, abaixo) se aplica igual aos dois pools.

## P1 — resolvido nesta sessão (parte 2)

4. **Validação de `Prerequisite` no picker de poder de nível.**
   `buildPickerOptions` (`src/lib/ui/pickerOptions.ts`) agora aceita um `validatePower?: (id) => boolean` opcional; poderes que o personagem não qualifica aparecem travados (novo estado `lockedPrereq`, "pré-requisitos não cumpridos") em vez de selecionáveis. `PendingChoicesDrawer` monta um `ValidatorContext` a partir do `derived` + store (nível, atributos finais, perícias treinadas, poderes já adquiridos, proficiências, maxCircle, devoção) e passa `validatePrerequisites`. Perícia/item não são afetados (só grants `{type:"ability"}`). **Testado no navegador**: Guerreiro nível 2 mostra Ambidestria (Des 2), Esgrimista (Int 1), Ataque Reflexo (Des 1), Golpe Pessoal (nv 5), Tornado de Dor (nv 6), Mestre em Arma (nv 12) etc. travados; Valentão/Aumento de Atributo/Ímpeto disponíveis.

5. **Bônus condicionado ao estado do ALVO / do PRÓPRIO personagem.**
   `conditions.ts` ganhou duas situacionais: `alvo-vulneravel` (caído/desprevenido/flanqueado/indefeso) e `proprio-vulneravel` (caído/desprevenido/flanqueado). A ficha (`CharacterSheetView`) passou a descrever `attackBonus`/`damageBonus`/RD (`resistance` com `damageType:"geral"`) nas linhas situacionais. Reescritos **Valentão** (Guerreiro+Lutador → conditional `alvo-vulneravel` com +2 ataque/+2 dano) e **Desprezar os Covardes** (Cavaleiro → conditional `proprio-vulneravel` com RD 5). **Testado no navegador**: com Valentão escolhido, a aba Perícias mostra o chip "vs. alvo caído/desprevenido/flanqueado/indefeso +4".

## P2 — resolvido nesta sessão

6. **Decisão de cutover do catálogo `data/classes/*` formalizada.**
   Comentário-cabeçalho em `src/lib/data/classes/index.ts`: o catálogo **não** será deletado (passou a ter papel real — PV/PM por nível) e o cutover completo (fazer `classGrants` ler daqui) fica **deferido** — o legado `classGrants`/`CLASS_ABILITIES` funciona e é coberto por `catalog-parity.test.ts` (28/28). Migrar seria refatoração grande sem ganho funcional. Preenchidas as 9 `description: "TODO"` das classes com texto real do livro. Comentário em `CLASS_SPELL_TRADITIONS` explicando por que só Clérigo/Arcanista entram (Bardo/Druida via escolha de escolas; Paladino/Caçador/Bárbaro via poderes avulsos).

## P1 — deferido: exige um subsistema de combate/ação (fora do escopo de uma ficha)

O que sobra do P1 **não são bugs** — é a fronteira arquitetural do projeto. Este engine **deriva uma ficha** (atributos, PV/PM, Defesa, perícias, magias); ele não tem resolvedor de rolagem de ataque, economia de ações, nem estado de cena/combate. Modelar os itens abaixo como mecânica de verdade exigiria construir esse subsistema — o que seria YAGNI para um app de ficha hoje. Onde a informação já aparece (a descrição do poder diz "gaste 1 PM para X"), o valor de estruturar é baixo. Ficam como **ability-flag** com teto documentado:

- **Ação ativável por gasto de PM** ("gaste 1 PM para +X até o fim da cena/turno") — Ataque Especial, Golpe Divino, Duelo, Marca da Presa, Fúria… Como *dado* já está na descrição; como *mecânica* precisa de toggles de combate + duração de cena.
- **Sistema de parceiros/companheiros** — Companheiro Animal, Autômato, Homúnculo, Familiar, Montaria Sagrada, Escudeiro, Pajem, Acompanhante. É um subsistema inteiro (statblock de parceiro, níveis iniciante/veterano/mestre).
- **Múltiplos ataques por ação** — Ambidestria, Trocação, Golpe Relâmpago, Frenesi. Sem resolvedor de ataque, não há onde plugar "+1 ataque".
- **Rerolagem condicional** — Destruidor, Persistente, Lendas e Histórias. Sem motor de rolagem, é display-only.
- **Escolha de arma específica para bônus** — Especialização em Arma, Golpe Pessoal, Foco em Arma. `damageBonus`/`attackBonus` só têm `weaponGroup` (categoria); "arma escolhida pelo jogador" precisaria de um mapeamento query→grant que não existe, e o efeito é display-only.
- **Formas alternativas** — Forma Selvagem (Druida), Vingador Sagrado (Paladino). Trocam PV/atributos/ataques temporariamente; precisa de um Grant "assumir forma" + estado de combate.
- **Bônus de atributo limitado pelo nível** (`min(atributo, nível)`) — Insolência, Autoconfiança, Casca Grossa, Braços Calejados. `Scaled` não tem a variante `min(attr, level)`; modelar sem o teto **over-granta** no nível baixo, então ficam flag até a variante existir.

## Resumo

| Item | Status |
|---|---|
| Habilidades de 1º nível (14 classes) | ✅ completo |
| Poderes de 2º-20º nível (14 classes) | ✅ catalogados (~230) |
| Seed do banco (classes) | ✅ resolvido — 14 classes reais, reseedado |
| `CLASS_DEFS` (PV/PM por nível) | ✅ resolvido — 9 classes que faltavam registradas |
| Level-up (PV/PM/perícias) | ✅ resolvido — botões +/− na ficha |
| Escolha de poder ao subir de nível | ✅ resolvido — pending-choice por nível |
| Validação de prerequisites no picker | ✅ resolvido (P1-A) — poderes inelegíveis travados |
| Condicionais por estado do alvo/próprio | ✅ resolvido (P1-B) — Valentão / Desprezar os Covardes |
| Cutover `data/classes/*` + descrições + comentários | ✅ resolvido (P2) — decisão formalizada |
| Ativável por PM / parceiros / multi-ataque / formas / etc. | ⛔ deferido — exige subsistema de combate (ver acima) |

> Bug NOVO encontrado e corrigido durante esta sessão (troca de abas da ficha travava sob reduced-motion) e limitações novas descobertas estão em [`classes-novos-problemas.md`](classes-novos-problemas.md).
