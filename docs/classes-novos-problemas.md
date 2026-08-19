# Novos problemas encontrados durante o P1/P2 das classes

Coisas que apareceram **no caminho** enquanto eu resolvia os P1/P2 do `classes-gaps-engine.md` — não faziam parte da lista original. **Todos os quatro já foram corrigidos** (o #1 na sessão do P1/P2; os #2 e #3 na sessão seguinte a pedido; o #4 identificado pelo usuário, que lembrou de uma regra do livro que eu não tinha coberto). Mantido como registro do que eram e como foram resolvidos.

## 4. [CORRIGIDO] Level-up só oferecia poderes da própria classe — faltava a troca por poder geral

**O que era.** O picker de "Poder de Classe" por nível (P1 #3) só consultava `category:["class"], sourceClasses:[slug]` — mostrava exclusivamente a lista de poderes daquela classe específica. Mas o livro tem uma regra própria, "Substituindo Poderes de Classe": **sempre que o personagem recebe um poder de classe, pode trocá-lo por um poder geral** (combate, destino, magia ou tormenta) em vez de escolher da lista da classe. Faltava essa opção — o picker não deixava o jogador nunca escolher, por exemplo, Esquiva ou Foco em Arma no lugar de um poder de Guerreiro.

**Como foi corrigido.**
- `resolveEntityQuery` (`queryResolver.ts`): o filtro por `sourceClasses` agora só restringe poderes que **têm** `sourceClasses` (poderes de classe). Poderes gerais (sem `sourceClasses`) sempre passam, independente da query pedir um `sourceClasses` específico — isso é o que permite uma única query devolver "poderes da classe X OU qualquer poder geral" sem duas consultas separadas.
- `classGrants` (`character.ts`): a query do nível passou a pedir `category: ["class", "combat", "destiny", "magic", "tormenta"]` junto com `sourceClasses:[slug]` — a categoria `"granted"` (poderes concedidos por devoção) fica de fora de propósito, não é geral.
- Validação de pré-requisitos (P1-A) continua se aplicando aos poderes gerais também — correto, já que eles têm os mesmos `Prerequisite` que qualquer outro poder do catálogo.

**Verificado no navegador**: a escolha de nível 2 de um Guerreiro foi de ~19 opções (só Poderes de Guerreiro) para 111 (soma o catálogo geral inteiro). Esquiva apareceu travada (Des exigida, personagem tinha Des baixo — pré-requisito funcionando certo mesmo em poder geral), Foco em Arma apareceu disponível (proficiência marcial do Guerreiro já cobre o pré-requisito) e foi escolhido/confirmado sem sobra de estado.

**Cobertura de teste**: 2 testes de engine confirmando que a query mistura os dois pools sem vazar poder de outra classe nem poder concedido, e que queries de item/perícia (que não usam `sourceClasses`) continuam intocadas pela mudança.

## 1. [CORRIGIDO] Troca de abas da ficha travava sob `prefers-reduced-motion`

**Sintoma.** Na ficha (`CharacterSheetView`), clicar em "Magias & Poderes" ou "Perícias" atualizava o estado da aba (`aria-selected` mudava) mas o conteúdo renderizado **não trocava** — ficava congelado na aba "Visão geral". Só acontece com reduced-motion ligado no SO/navegador.

**Causa.** Mesmo bug já corrigido no `CharacterWizard`: o `<AnimatePresence mode="wait">` só monta o novo filho depois que a animação de SAÍDA do filho anterior dispara `onAnimationComplete`. Sob reduced-motion esse evento não dispara de forma confiável → a nova aba nunca monta. O fix do wizard (bypass do AnimatePresence) nunca tinha sido replicado aqui.

**Como foi corrigido.** Removido o `mode="wait"` do `AnimatePresence` das abas (`CharacterSheetView.tsx`). Sem "wait", a aba nova monta na hora (não espera a saída da anterior), então mesmo que a saída "trave" o conteúdo novo aparece. Verificado no navegador: as três abas trocam normalmente sob reduced-motion.

**Por que importava agora.** Além de ser um bug real para usuários com reduced-motion, ele estava **bloqueando a verificação do P1-B** — o bônus situacional do Valentão só aparece na aba Perícias, que estava inacessível.

**Follow-up (opcional).** Auditar se há outros `AnimatePresence mode="wait"` no código que não tenham o bypass/ajuste de reduced-motion. Achei dois até agora (wizard — já corrigido antes; abas da ficha — corrigido agora). Vale um grep por `mode="wait"` de tempos em tempos.

## 2. [CORRIGIDO] `Power` não tinha flag de "repetível" — picker não deduplicava poder já adquirido

**O que era.** Ao plugar a validação de pré-requisitos no picker (P1-A), notei que ele **não impedia repicar um poder que você já tem**. No livro, a maioria dos poderes é de escolha única, mas 14 do catálogo são explicitamente repetíveis ("quantas vezes quiser" / "outras vezes para X diferentes" / "até três vezes").

**Como foi corrigido** (seguindo a sugestão original):
- `repeatable?: boolean` adicionado ao tipo `Power` (`src/types/powers.ts`).
- Os 14 poderes repetíveis marcados via `REPEATABLE_IDS` normalizado no load do `class.ts` (um lugar só, em vez de 14 flags espalhadas).
- `buildPickerOptions` ganhou um predicado `isOwned?`; o `PendingChoicesDrawer` o monta como `acquiredPowerIds.has(id) && !POWER_BY_ID[id]?.repeatable`. Poder de escolha única já adquirido aparece travado como `alreadyOwned` ("já adquirido"); repetíveis nunca contam como adquiridos.

**Verificado no navegador**: Guerreiro nível 3 com Bater e Correr (escolha única) já pego no nível 2 → "já adquirido" (travado); Aumento de Atributo (repetível) → continua disponível; Valentão (única, nunca pego) → disponível.

## 3. [CORRIGIDO] `Scaled` não modelava `min(atributo, nível)`

**O que era.** Braços Calejados, Insolência, Autoconfiança (e Casca Grossa) somam um atributo "limitado pelo nível". `Scaled` tinha a variante `{attr}` (modificador cheio) mas não `min(mod, nível)`. Modelar com `{attr}` puro **over-granta** em nível baixo (Car +4 no nível 2 daria +4 na Defesa em vez de +2). Por isso continuavam ability-flag.

**Descoberta no caminho.** Ao investigar, percebi que a variante `{attr}` **também não estava sendo resolvida** para pv/pm/defense/skillBonus — `resolveScaled` retorna 0 para ela (os modifiers finais só existem depois do passo de grants), mas não havia resolução em display-time. Isso significava que 3 poderes que catalogei antes com `{attr}` estavam silenciosamente dando **0**: Totem Espiritual (+Sab PM), Elo com a Natureza (+Sab PM), Presença Paralisante (+Car Iniciativa). E descobri de quebra que `maxPm` **nunca somava `pmFromGrants`** (bug pré-existente: Poder Mágico, Paladino do "Bem" etc. tinham seu bônus de PM perdido).

**Como foi corrigido** (o mesmo mecanismo resolve tudo):
- Nova variante `{ attrCappedByLevel: AttrKey }` no `Scaled`.
- `grants.ts` coleta escalas por atributo em `ResolvedGrants.attrScalings` / `skillAttrScalings` (via helper `attrScalingOf`), tanto de `{attr}` quanto de `{attrCappedByLevel}`.
- `character.ts` resolve essas escalas em display-time, onde os modifiers já existem: `capByLevel → min(mod, nível)`, senão `mod`. Somadas a maxPv, maxPm, Defesa e perícias. Aproveitei para somar `pmFromGrants` ao `maxPm` (o bug pré-existente).
- Adicionadas as condições `sem-armadura-pesada` e `sem-armadura-pesada-nem-escudo` (`conditions.ts`) para as restrições desses poderes — isso também consertou Pele de Ferro do Bárbaro, que eu havia catalogado com `when:"sem-armadura-pesada"` sem a condição existir (conditional silenciosamente morto).
- Reescritos Insolência/Autoconfiança (`abilities.ts`) e Braços Calejados (`class.ts`) com `conditional` + `defense {attrCappedByLevel}`.

**Verificado**: 7 testes de engine cobrindo cap-por-nível, restrição de armadura/escudo, +attr PM e +attr perícia. `tsc` limpo, 316/316 na suíte.

---

### Nota sobre o resto do P1

Os demais itens P1 (ativável-por-PM como mecânica de combate, sistema de parceiros, múltiplos ataques, rerolagem, formas alternativas) **não são novos** — já estavam no `classes-gaps-engine.md`. A conclusão sobre eles é uma **decisão de escopo**, não um achado: exigem um subsistema de combate/economia-de-ação que o engine (um derivador de ficha) não tem e que seria YAGNI construir agora. Ficam registrados na seção "P1 — deferido" do gaps doc, não aqui.
