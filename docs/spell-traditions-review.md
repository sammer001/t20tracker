# Revisão de Tradições do Catálogo de Magias

Este documento é o portão de revisão humana para a etiquetagem de tradição do catálogo de magias do Tormenta20. A decisão de processo é: Claude faz a triagem inicial, o usuário revisa contra o Livro Básico antes do merge. As linhas marcadas com ⚠ média são a prioridade — representam casos onde a escola ou contexto da magia admite dúvida sobre qual lista do Livro a inclui. Linhas com "alta" têm alta confiança (magias cujo flavor é arcano-exclusivo por convenção T20 ou universal notória, como Luz).

| id | nome | círculo | escola | tradição | confiança |
|---|---|---|---|---|---|
| armadura-arcana | Armadura Arcana | 1 | Abjuração | arcana | alta |
| alarme | Alarme | 1 | Abjuração | arcana | ⚠ média |
| resistencia-energia | Resistência a Energia | 1 | Abjuração | ambas | ⚠ média |
| tranca-arcana | Tranca Arcana | 1 | Abjuração | arcana | alta |
| aviso | Aviso | 1 | Adivinhação | divina | ⚠ média |
| compreensao | Compreensão | 1 | Adivinhação | ambas | ⚠ média |
| concentracao-combate | Concentração de Combate | 1 | Adivinhação | divina | ⚠ média |
| visao-mistica | Visão Mística | 1 | Adivinhação | ambas | ⚠ média |
| conjurar-monstro | Conjurar Monstro | 1 | Convocação | arcana | alta |
| area-escorregadia | Área Escorregadia | 1 | Convocação | arcana | alta |
| nevoa | Névoa | 1 | Convocação | arcana | ⚠ média |
| teia | Teia | 1 | Convocação | arcana | alta |
| sono | Sono | 1 | Encantamento | arcana | alta |
| adaga-mental | Adaga Mental | 1 | Encantamento | arcana | alta |
| enfeiticar | Enfeitiçar | 1 | Encantamento | arcana | alta |
| hipnotismo | Hipnotismo | 1 | Encantamento | arcana | ⚠ média |
| explosao-chamas | Explosão de Chamas | 1 | Evocação | arcana | alta |
| luz | Luz | 1 | Evocação | ambas | alta |
| seta-infalivel | Seta Infalível de Talude | 1 | Evocação | arcana | alta |
| toque-chocante | Toque Chocante | 1 | Evocação | arcana | alta |
| criar-ilusao | Criar Ilusão | 1 | Ilusão | arcana | alta |
| disfarce-ilusorio | Disfarce Ilusório | 1 | Ilusão | arcana | alta |
| imagem-espelhada | Imagem Espelhada | 1 | Ilusão | arcana | alta |
| leque-cromatico | Leque Cromático | 1 | Ilusão | arcana | alta |
| amedrontar | Amedrontar | 1 | Necromancia | arcana | ⚠ média |
| escuridao | Escuridão | 1 | Necromancia | ambas | ⚠ média |
| raio-enfraquecimento | Raio do Enfraquecimento | 1 | Necromancia | arcana | alta |
| vitalidade-fantasma | Vitalidade Fantasma | 1 | Necromancia | arcana | ⚠ média |
| arma-magica | Arma Mágica | 1 | Transmutação | ambas | ⚠ média |
| primor-atletico | Primor Atlético | 1 | Transmutação | ambas | ⚠ média |
| queda-suave | Queda Suave | 1 | Transmutação | arcana | alta |
| transmutar-objetos | Transmutar Objetos | 1 | Transmutação | arcana | alta |
| resistencia-elementos | Resistência a Elementos | 2 | Abjuração | ambas | ⚠ média |
| teia | Teia | 2 | Convocação | arcana | alta |
| sugestao | Sugestão | 2 | Encantamento | arcana | alta |
| invisibilidade | Invisibilidade | 2 | Ilusão | arcana | alta |
| silencio | Silêncio | 2 | Ilusão | ambas | ⚠ média |
| drenagem-de-energia | Drenagem de Energia | 2 | Necromancia | arcana | alta |
| levitar | Levitar | 2 | Transmutação | arcana | alta |
| bola-de-fogo | Bola de Fogo | 3 | Evocação | arcana | alta |
| relampago | Relâmpago | 3 | Evocação | arcana | alta |
| animacao-de-mortos | Animação de Mortos | 3 | Necromancia | ambas | ⚠ média |
| voo | Voo | 3 | Transmutação | arcana | alta |
| muro-de-fogo | Muro de Fogo | 4 | Evocação | arcana | ⚠ média |
| fantasma-devorador | Fantasma Devorador | 4 | Necromancia | arcana | alta |
| meteorito | Chuva de Meteoros | 5 | Evocação | arcana | alta |
| parar-o-tempo | Parar o Tempo | 5 | Transmutação | arcana | alta |

## Notas

**`id: "teia"` duplicado (círculos 1 e 2):** O catálogo contém duas entradas com o mesmo `id: "teia"` — uma de 1º círculo (Convocação, descrição resumida) e outra de 2º círculo (Convocação, imobiliza área). Ambas foram etiquetadas como `arcana`. Esta é uma quirk pré-existente no arquivo; não foi corrigida nesta fatia e está fora de escopo deste PR.

**Lista do Clérigo vai encolher visivelmente:** Com a maioria das magias do catálogo etiquetadas como `arcana`, o filtro por tradição divina retornará apenas as marcadas `divina` ou `ambas` — atualmente: Aviso, Compreensão, Concentração de Combate, Visão Mística, Resistência a Energia, Luz, Escuridão, Arma Mágica, Primor Atlético, Resistência a Elementos, Silêncio, Animação de Mortos (12 de 47). Isto é **correto por regra** — o catálogo é de magias arcanas por padrão; o conteúdo divino será adicionado conforme o Livro Básico for transcrito para fatias futuras.

Corrija qualquer linha respondendo com `id → tradição` e a fatia é ajustada antes do merge.
