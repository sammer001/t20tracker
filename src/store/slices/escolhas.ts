// ============================================================
// FATIA: ESCOLHAS
// ============================================================
// Duas coisas que parecem uma só e não são:
//
//   classAbilitiesChoices  sub-escolhas de HABILIDADE DE CLASSE (o Caminho do
//                          Arcanista, o foco do Bruxo). Têm ciclo próprio:
//                          rascunho → finalizada, e finalizar dispara efeitos
//                          permanentes.
//   resolvedChoices        o que o jogador escolheu nas pendências do motor
//                          (o poder do nível, a arma da origem). É o que
//                          alimenta deriveCharacter.
//
// A segunda precisa de `syncChoiceItems`: escolher um ITEM numa pendência tem
// que colocá-lo na mochila — resolvedChoices sozinho alimenta o motor de
// grants, não o inventário. É mais uma costura entre fatias (esta escreve na
// de inventário, via reinject). Os dois helpers moravam em character-store.ts
// e eram importados de lá — um ciclo fatia → store → fatia —, mas só esta
// fatia os usa, e ela já enxerga o estado inteiro pelo tipo.

import type { Grant } from "../../types/grants";
import type { CriadorDeFatia } from "./tipos";
import type { CharacterState } from "../character-store";
import { toCreationItem, type CreationItem, type EquipSlot } from "../../lib/constants/items";
import {
  ARCANE_FOCI,
  type AbilityChoiceData,
  type ArcanePathChoiceData,
  type ClassAbilityChoice,
} from "../../lib/constants/classAbilities";
import { reinject } from "./reinject";
import { getClassAbilities } from "../../lib/constants/classAbilities";
import { escolhaCompleta, grantsDasEscolas } from "../../lib/character/escolhasDeClasse";

export interface FatiaDeEscolhas {
  // Sub-escolhas das Habilidades de Classe (chave = ability.id)
  // ex.: { "arcanista-caminho": { data: "mago", isFinalized: true } }
  classAbilitiesChoices: Record<string, ClassAbilityChoice>;
  setClassAbilityChoice: (abilityId: string, choiceData: AbilityChoiceData) => void;
  // Trancamento permanente da escolha (sela a sub-escolha, sem mais edição).
  finalizeAbilityChoice: (abilityId: string) => void;
  // Sela de uma vez as sub-escolhas da classe que já estão completas (o
  // "Confirmar Classe" do assistente). As incompletas ficam como estão.
  selarEscolhasCompletas: (classNameValue: string) => void;
  // Reversão da etapa de Habilidades de Classe (botão "Voltar"): desfaz as
  // sub-escolhas E todos os efeitos injetados (Grimório/Foco, bônus de magia),
  // sem deixar item órfão. Idempotente.
  revertClassAbilities: () => void;
  // ─── Resolução unificada de escolhas (Motor de Grants) ──────
  // Generaliza isFinalized: choiceId → grants efetivamente escolhidos.
  // Cobre num só lugar: distribuição racial, caminho do Arcanista,
  // perícia do Ladino e benefícios de Origem.
  resolvedChoices: Record<string, Grant[]>;
  resolveChoice: (choiceId: string, grants: Grant[]) => void;
  clearResolvedChoice: (choiceId: string) => void;
}

export const criarFatiaDeEscolhas: CriadorDeFatia<FatiaDeEscolhas> = (set) => ({
  classAbilitiesChoices: {},
  resolvedChoices: {},

  setClassAbilityChoice: (abilityId, choiceData) =>
    set((state) => {
      const existing = state.classAbilitiesChoices[abilityId];
      state.classAbilitiesChoices[abilityId] = {
        data: choiceData,
        // Editar mantém o trancamento atual; na prática a UI só permite
        // editar enquanto a escolha não foi finalizada.
        isFinalized: existing?.isFinalized ?? false,
      };
    }),

  finalizeAbilityChoice: (abilityId) =>
    set((state) => {
      const existing = state.classAbilitiesChoices[abilityId];
      if (!existing || existing.isFinalized) return; // idempotente
      existing.isFinalized = true;

      // Efeitos colaterais permanentes do Caminho do Arcanista.
      if (abilityId === "arcanista-caminho") {
        const data = existing.data;
        if (data && typeof data === "object" && !Array.isArray(data)) {
          applyArcanePathEffects(state, data);
        }
      }
    }),

  selarEscolhasCompletas: (classNameValue) =>
    set((state) => {
      for (const ability of getClassAbilities(classNameValue)) {
        if (!ability.hasChoices) continue;
        const entry = state.classAbilitiesChoices[ability.id];
        if (!entry || entry.isFinalized || !escolhaCompleta(ability, entry.data)) continue;
        entry.isFinalized = true;
        // Mesmos efeitos de finalizeAbilityChoice e de resolveChoice.
        if (ability.id === "arcanista-caminho") {
          const data = entry.data;
          if (data && typeof data === "object" && !Array.isArray(data)) applyArcanePathEffects(state, data);
        }
        if (ability.choiceType === "spell-schools") {
          const grants = grantsDasEscolas(ability, entry.data);
          state.resolvedChoices[ability.id] = grants;
          syncChoiceItems(state, ability.id, grants);
        }
      }
    }),

  revertClassAbilities: () =>
    set((state) => {
      // Fonte única → recompute: zera as sub-escolhas e TODOS os efeitos
      // colaterais injetados, para "Voltar" não deixar lixo de estado.
      state.classAbilitiesChoices = {};
      state.bonusSpellsLimit = 0;
      // Reverter habilidades invalida as regras de acesso que gatearam o
      // grimório — as magias escolhidas sob as escolas antigas caem junto.
      state.knownSpells = [];
      delete state.resolvedChoices["arcanista-caminho"];
      delete state.resolvedChoices["bardo-escolas"];
      delete state.resolvedChoices["druida-escolas"];

      // Remove os itens arcanos injetados (mesmo prefixo da injeção).
      state.creationInventory = state.creationInventory.filter(
        (i) => !i.instanceId.startsWith("arcana-")
      );
      // Desequipa qualquer item arcano que estivesse no paper-doll.
      for (const [slot, item] of Object.entries(state.equippedItems) as [
        EquipSlot,
        CreationItem | undefined
      ][]) {
        if (item && item.instanceId.startsWith("arcana-")) {
          delete state.equippedItems[slot];
          if (slot === "mainHand") state.mainHandGrip = "1H";
        }
      }
    }),

  resolveChoice: (choiceId, grants) =>
    set((state) => {
      state.resolvedChoices[choiceId] = grants;
      syncChoiceItems(state, choiceId, grants);
    }),

  clearResolvedChoice: (choiceId) =>
    set((state) => {
      delete state.resolvedChoices[choiceId];
      syncChoiceItems(state, choiceId, []);
    }),

});

// Escolher um item no picker (pendingChoices) precisa colocá-lo na mochila —
// resolvedChoices sozinho só alimenta o motor de grants, não o inventário.
export function syncChoiceItems(
  state: CharacterState,
  choiceId: string,
  grants: Grant[]
) {
  reinject(
    state,
    `choice-${choiceId}-`,
    grants.flatMap((g, idx) =>
      g.type === "item"
        ? Array.from({ length: g.qty ?? 1 }, (_, n) =>
            toCreationItem(g.itemId, `choice-${choiceId}-${idx}-${n}`)
          )
        : []
    )
  );
}

// ============================================================
// EFEITOS COLATERAIS — Caminho do Arcanista
// ============================================================
// Recebe o draft (immer) e injeta itens/bônus conforme o caminho.
// Itens usam o prefixo "arcana-" (mesmo padrão dos itens de origem),
// ficando visíveis na mochila do paper-doll e sobrevivendo aos passos
// seguintes (Origem e Inventário preservam itens não-prefixados deles).
export function applyArcanePathEffects(state: CharacterState, data: ArcanePathChoiceData) {
  // Idempotência TOTAL: a função RECONSTRÓI os efeitos do caminho, nunca
  // acumula. Zera tanto os itens arcanos previamente injetados quanto o bônus
  // de magia — assim chamá-la duas vezes (ou trocar de caminho sem revert)
  // produz o mesmo estado, sem depender do guard externo de finalize.
  state.creationInventory = state.creationInventory.filter(
    (i) => !i.instanceId.startsWith("arcana-")
  );
  state.bonusSpellsLimit = 0;

  if (data.path === "mago") {
    // Mago: inicia com um Grimório (equipável como foco de conjuração) e
    // aprende uma magia extra de 1º Círculo.
    state.creationInventory.push({
      instanceId: "arcana-grimorio",
      name: "Grimório",
      category: "gear",
      weight: 1,
      price: "—",
      equipSlot: "offHand",
      traits: ["foco"],
      description:
        "Tomo encadernado em couro escuro, lavrado com filigranas de prata nas bordas. Foco de conjuração: o Mago precisa empunhá-lo para lançar suas magias.",
    });
    state.bonusSpellsLimit += 1;
  } else if (data.path === "bruxo" && data.focus) {
    // Bruxo: o Foco escolhido vira um item físico equipável. O slot depende
    // do tipo (implemento de mão → mainHand; Orbe → accessory).
    const focusDef = ARCANE_FOCI.find((f) => f.label === data.focus);
    state.creationInventory.push({
      instanceId: "arcana-foco",
      name: `Foco: ${data.focus}`,
      category: "gear",
      weight: 0.5,
      price: "—",
      equipSlot: focusDef?.equipSlot ?? "offHand",
      traits: ["foco"],
      description: `Foco arcano (${data.focus}) — canaliza a magia do Bruxo através do pacto firmado com seu patrono.`,
    });
  }
  // Feiticeiro: a Linhagem fica registrada em data.lineage (sem item físico).
}
