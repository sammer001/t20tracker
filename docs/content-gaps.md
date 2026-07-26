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
| `constants/companions.ts` | Cão de Guarda | `grants` (skillBonus) | mecânico | média | bônus não conferido; `completeness:"partial"` |
| `constants/companions.ts` | Falcão | classificação (`animal_basico`) | descritivo | baixa | `completeness:"partial"` |
| `constants/companions.ts` | Cavalo, Pônei, Pônei de Guerra, Trobo, Cavalo de Guerra | `cargoCapacity` | mecânico | **alta** | consumido por `CompanionSlots.tsx` (barra de capacidade); `completeness:"partial"` em cada |
| `constants/companions.ts` | Cavalo de Guerra | `grants` (skillBonus Intimidação) | mecânico | média | bônus é decisão de design própria, não vem do livro (mantido de propósito) |
| `constants/companions.ts` | Carroça, Bote | `price` | descritivo | baixa | preço não afeta nenhum cálculo hoje |
| `constants/companions.ts` | Carroça, Bote | `cargoCapacity` | mecânico | **alta** | mesmo motivo das montarias |
| `constants/origins.ts` | Capanga, Escravo, Fazendeiro, Forasteiro, Gladiador, Trabalhador | `grantedItems` (arma/ferramenta abstrata) | mecânico | média | não resolve a um `Item` real — **escopo da Tarefa 3** desta sessão, não duplicado aqui |
| `classes/lutador.ts`, `cavaleiro.ts`, `ladino.ts`, `inventor.ts`, `barbaro.ts`, `clerigo.ts` | `ClassDef` (nível 1 apenas) | `grantsByLevel` | mecânico | baixa | catálogo `ClassDef.grantsByLevel` **não é lido** por `classGrants()`/`character.ts` (caminho legado `CLASS_ABILITIES` é quem alimenta o personagem de verdade hoje — ver decisão de cutover em `classes/index.ts`); `completeness:"partial"` |

## Fora desta tabela (já rastreados em docs próprios, não duplicados)

- Poderes ativos sem `pmCost`/toggle, `pmCostReduction` por-spell não aplicado,
  escolhas não modeláveis estaticamente (`abilities.ts`, `powers/magic.ts`,
  `powers/combat.ts`, `grantedPowers.ts`) — ver `docs/poderes-gaps-engine.md`.
- Itens do catálogo que não resolvem grants de origem, categorias de arma —
  ver `docs/itens-gaps-engine.md`.
- Magias divinas não cadastradas — **resolvido na Tarefa 1** desta sessão
  (ver `docs/magias-gaps-engine.md` para o histórico anterior).
- Comentários `// TODO:` em `spells.ts:122,148` e `abilities.ts:13,28` são
  notas de **schema** (sobre o campo em si, não sobre uma entrada de dado) —
  não são pendência de conteúdo, ficam como estão.

## Não fazia parte deste pedido

Nenhum valor de regra foi inventado para "fechar" pendência — os campos
`completeness` marcam a lacuna, não a preenchem. `sizes.ts` e o
`overloadPenalty` de `character.ts` não têm um "dado" tipado para carregar
`completeness` (são constantes de config, não entradas de catálogo);
ficaram só com o comentário atualizado apontando para este doc.
