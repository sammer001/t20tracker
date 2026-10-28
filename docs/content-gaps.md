# Pendências de conteúdo (TODO/revisar) — rastreio central

> Contexto: marcadores `TODO(revisar)`, `TODO: confirmar valores do livro`
> e placeholders de conteúdo licenciado estavam espalhados por
> `companions.ts`, `divindades/*.ts`, `origins.ts`, `sizes.ts`,
> `classes/*.ts` e `engine/character.ts`. Este doc centraliza o rastreio;
> o campo opcional `completeness?: "complete" | "partial" | "placeholder"`
> (ver `src/types/index.ts`) marca a entrada de dado na fonte, e
> `scripts/check-content-completeness.ts` falha o CI se uma entrada com
> pendência **mecânica** estiver marcada `complete`, ou se surgir um `TODO`
> novo fora da allowlist deste script.
>
> Tipo de pendência: **mecânico** (afeta um cálculo real — carga, bônus,
> penalidade) | **descritivo** (falta/impreciso só no texto) |
> **licenciado** (texto do livro não pode ser transcrito, falta preencher).
> Severidade: **alta** só quando o valor incorreto/ausente já é consumido
> por um cálculo ao vivo; caso contrário **média**; texto puro que não
> alimenta nada é **baixa**.

## Tabela

| Arquivo | Entrada | Campo | Tipo | Severidade | Nota |
|---|---|---|---|---|---|
| `divindades/khalmyr.ts` | Khalmyr | `obrigacoes`, `crencas` | licenciado | média | texto do livro não cadastrado; `completeness:"placeholder"` |
| `divindades/tenebra.ts` | Tenebra | `obrigacoes`, `crencas` | licenciado | média | idem; obrigação inclui restrição diurna não descrita |
| `divindades/wynna.ts` | Wynna | `obrigacoes`, `crencas` | licenciado | média | idem |
| `constants/sizes.ts` | `SIZE_MODIFIER` (todos os tamanhos) | `defenseAtk`, `loadFactor` | mecânico | **alta** | `loadFactor` entra direto no cálculo de `maxLoad` (`engine/character.ts`) |
| `engine/character.ts` | cálculo de carga | `overloadPenalty` (fixo `2`) | mecânico | **alta** | penalidade de sobrecarga aplicada na Defesa/testes, valor não conferido |
| `engine/character.ts` | deslocamento | `HEAVY_LOAD_SPEED_PENALTY` (fixo `3`) | mecânico | média | redução de deslocamento por armadura pesada/sobrecarga; magnitude não conferida contra o livro |
| `constants/companions.ts` | Cão de Guarda | `grants` (skillBonus) | mecânico | média | bônus não conferido; `completeness:"partial"` |
| `constants/companions.ts` | Falcão | classificação (`animal_basico`) | descritivo | baixa | `completeness:"partial"` |
| `constants/companions.ts` | Cavalo, Pônei, Pônei de Guerra, Trobo, Cavalo de Guerra | `cargoCapacity` | — | — | **resolvido**: o livro não dá carga própria às montarias, só os Alforjes (10 espaços); a capacidade inventada foi removida |
| `constants/companions.ts` | Cavalo de Guerra | `grants` (skillBonus Intimidação) | mecânico | média | bônus é decisão de design própria, não vem do livro (mantido de propósito) |
| `constants/companions.ts` | Bote | `price` | descritivo | baixa | o Bote não existe no livro (há Canoa, T$ 50); Carroça **resolvida** (T$ 30) |
| `constants/companions.ts` | Bote | `cargoCapacity` | mecânico | média | idem; Carroça **resolvida** (80 espaços, conferido com o livro) |
| `constants/origins.ts` | Escravo | `grantedItems` ("arma simples aprimorada") | mecânico | média | **resolvido parcialmente na Tarefa 3** (Item ganhou `quality`), mas nenhuma arma "aprimorada" existe no catálogo — modelar o bônus de obra-prima exigiria inventar valor não conferido aqui |
| `constants/origins.ts` | Fazendeiro | `grantedItems` ("ferramenta de trabalho aprimorada") | mecânico | média | mesmo motivo do Escravo, mais a ambiguidade de qual Ofício associar (perícia sem sub-especialização, ver `docs/deuses-origens-gaps-engine.md` #9) |
| `constants/items.ts` | Traje de Sacerdote, Traje Típico, Uniforme Militar, Insígnia Militar, Avental, Panela, Joia de Família, Baralho, Três Bolas Coloridas, Kit de Fogo, Bússola, Anel de Sinete, Manto Cerimonial, Rolo de Macarrão, Martelo de Carne, Peitoral de Bronze, Armadura de Gladiador, Adereço de Gangue | `weight`, `price` | descritivo | baixa | itens citados pelas origens que o livro lista sem tabela própria; valores seguem o análogo mais próximo do catálogo e só entram na carga; `completeness:"partial"` (ver `docs/inventario-origens-pendingchoices.md`) |
| `constants/items.ts` | armas, armaduras e escudos da expansão "Novos Equipamentos" (Bastão Lúdico → Sifão Cáustico, Armadura Sensual → Sagna) | `weight` | descritivo | baixa | a tabela nova do livro traz **espaços**, não quilos: preço, dano, crítico, bônus/penalidade e espaços são do livro; só o kg é estimado pelo análogo mais próximo do catálogo (não alimenta cálculo nenhum — a carga usa `spaces`); `completeness:"partial"` em cada |
| `constants/items.ts` | armas/armaduras da expansão com regra própria (Cinquedea, Serrilheira, Broquel, Escudo de Vime, Armadura de Chumbo, Colete Fora da Lei…) | efeitos especiais | mecânico | média | o efeito está descrito na `description` mas **não vira grant**: dado extra por flanqueio, RD, resistência a magia, bônus por tipo de arma e camuflagem não são aplicados pelo motor (ver `docs/itens-gaps-engine.md`) |
| `constants/companions.ts` | Cão Vira-Lata, Gato, Rato, Pombo, Pássaro Canoro, Esquilo | `price`, `grants` | descritivo | baixa | bichos de estimação das origens Pivete/Selvagem; sem bônus de propósito (o livro não dá) e sem preço de tabela; tag `animal_estimacao` os mantém fora das queries de parceiro/montaria; `completeness:"partial"` |
| `classes/lutador.ts`, `cavaleiro.ts`, `ladino.ts`, `inventor.ts`, `barbaro.ts`, `clerigo.ts` | `ClassDef` (nível 1 apenas) | `grantsByLevel` | mecânico | baixa | catálogo `ClassDef.grantsByLevel` **não é lido** por `classGrants()`/`character.ts` (caminho legado `CLASS_ABILITIES` é quem alimenta o personagem de verdade hoje — ver decisão de cutover em `classes/index.ts`); `completeness:"partial"` |

## Fora desta tabela (já rastreados em docs próprios, não duplicados)

- Poderes ativos sem `pmCost`/toggle, `pmCostReduction` por-spell não aplicado,
  escolhas não modeláveis estaticamente (`abilities.ts`, `powers/magic.ts`,
  `powers/combat.ts`, `grantedPowers.ts`) — ver `docs/poderes-gaps-engine.md`.
- Itens do catálogo que não resolvem grants de origem, categorias de arma —
  ver `docs/itens-gaps-engine.md`.
- Magias divinas não cadastradas — **resolvido na Tarefa 1** desta sessão
  (ver `docs/magias-gaps-engine.md` para o histórico anterior).
- Itens abstratos em grants de origem (Capanga, Forasteiro, Gladiador,
  Trabalhador) — **resolvidos na Tarefa 3** desta sessão via o novo grant
  `itemChoice` (`filter` + `lib/engine/itemChoice.ts::resolveItemChoice`).
  Escravo e Fazendeiro ficaram de fora (ver linhas acima).
- Comentários `// TODO:` em `spells.ts:122,148` e `abilities.ts:13,28` são
  notas de **schema** (sobre o campo em si, não sobre uma entrada de dado) —
  não são pendência de conteúdo, ficam como estão.

## Não fazia parte deste pedido

Nenhum valor de regra foi inventado para "fechar" pendência — os campos
`completeness` marcam a lacuna, não a preenchem. `sizes.ts` e o
`overloadPenalty` de `character.ts` não têm um "dado" tipado para carregar
`completeness` (são constantes de config, não entradas de catálogo);
ficaram só com o comentário atualizado apontando para este doc.
