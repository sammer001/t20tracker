// ============================================================
// TORMENTA20 — Itens de Equipamento Inicial
// Usados na etapa de criação de personagem (InventoryManager)
// Fonte: Tormenta20 Jogo do Ano, Capítulo 5 — Equipamento
// ============================================================

import type { Grant, WeaponRange, ItemQuality } from "../../types/grants";
import type { ContentCompleteness } from "../../types";

export type ItemCategory = "weapon" | "armor" | "shield" | "gear" | "companion" | "mount" | "vehicle";
export type WeaponGrip = "1H" | "2H";

// Slots de equipamento válidos para o sistema de ficha
// SEM slot de escudo próprio: escudo ocupa a mão secundária (offHand), como
// qualquer arma leve ou foco — evita equipar arma 1M + arma leve + escudo
// simultaneamente (3 itens em 2 mãos), que não é praticável.
export type EquipSlot =
  | "head"          // Cabeça
  | "body"          // Corpo / Armadura (também vestuário — mesmo slot)
  | "mainHand"      // Mão Principal
  | "offHand"       // Mão Secundária (arma leve, foco OU escudo)
  | "rangedWeapon"  // Arma à Distância
  | "colar"         // Colar / amuleto
  | "anel1"         // Anel I
  | "anel2"         // Anel II
  | "feet"          // Pés
  | "companion"     // Companheiro animal
  | "mount"         // Montaria
  | "vehicle"       // Veículo
  | "none";         // Não equipável — fica apenas na mochila

export const EQUIP_SLOT_LABEL: Record<EquipSlot, string> = {
  head:         "Cabeça",
  body:         "Corpo",
  mainHand:     "Mão Principal",
  offHand:      "Mão Secundária",
  rangedWeapon: "Arma à Distância",
  colar:        "Colar",
  anel1:        "Anel I",
  anel2:        "Anel II",
  feet:         "Pés",
  companion:    "Companheiro",
  mount:        "Montaria",
  vehicle:      "Veículo",
  none:         "Mochila",
};

// Categoria de armadura/escudo (para checagem de proficiência).
export type ArmorCategory = "leve" | "pesada" | "escudo";

// Raridade do item (T20). Aplica a QUALQUER item; usada para color-coding.
export type ItemTier = "comum" | "incomum" | "raro" | "lendário" | "mítico";

// Tipo fino do item — usado por slots TIPADOS (anel aceita só ring; colar só
// necklace). Itens comuns deixam `kind` ausente.
export type ItemKind = "ring" | "necklace";

export interface CreationItemDef {
  name: string;
  category: ItemCategory;
  weight: number;    // kg
  price: string;     // ex: "70 TO"
  damage?: string;   // ex: "1d8 cort" — apenas armas
  // Mecânica de proteção (armaduras e escudos):
  defenseBonus?: number;        // bônus à Defesa (era `defense`)
  armorPenalty?: number;        // penalidade de armadura (testes de FOR/DES)
  armorCategory?: ArmorCategory;// categoria — cruza com proficiências da classe
  // Categoria de proficiência da ARMA — usada pelos filtros dos dropdowns do
  // kit inicial e por checagens de proficiência. "exotica"/"fogo" exigem
  // treinamento específico (poder ou proficiência dedicada), não cobertos
  // pela proficiência marcial de classe.
  weaponCategory?: "simples" | "marcial" | "exotica" | "fogo";
  // Alcance da arma. Ausente + category:"weapon" → derivado de `groups`
  // (groups:["ranged"] já cobre 100% das armas à distância do catálogo; ver
  // lib/engine/itemChoice.ts). Só precisa ser setado explicitamente se algum
  // item quiser sobrescrever essa derivação.
  weaponRange?: WeaponRange;
  // Qualidade (T20: comum vs. aprimorado/obra-prima). Ausente = "standard".
  quality?: ItemQuality;
  equipSlot: EquipSlot;
  description: string;
  // Características dinâmicas (IDs do dicionário lib/constants/itemTraits.ts).
  // Substituem as antigas flags booleanas — ex.: ["leve", "finesse"].
  traits?: string[];
  // Espaços de inventário ocupados (T20). Ausente = 1 espaço.
  spaces?: number;
  // Perfil de crítico T20 (dois valores). Ausentes = padrão 20/×2.
  // Ex.: critMargin 19 + critMultiplier 3 → "19/×3".
  critMargin?: number;      // ameaça em (margem)–20; padrão 20
  critMultiplier?: number;  // multiplicador de dano no crítico; padrão 2
  // Raridade — aplica a qualquer item (color-coding discreto na lista).
  tier?: ItemTier;
  // Tipo fino p/ slots tipados (anel ↔ ring, colar ↔ necklace).
  kind?: ItemKind;
  // Tags livres para query (ex.: ["animal_basico", "montaria_basica"]).
  tags?: string[];
  // Grupos mecânicos de arma para scoping de grants (attackBonus/damageBonus).
  // Ex.: ["melee", "axes-and-hammers"]. Ausente = arma não pertence a nenhum grupo.
  groups?: string[];
  // Espaços de carga que um mount/vehicle transporta (Fase 3).
  cargoCapacity?: number;
  // Bônus portados pelo item enquanto equipado/no slot (Fase 4).
  grants?: Grant[];
  // Ausente/"complete" = valores conferidos contra o livro. "partial" = algum
  // campo (preço/carga/bônus) ainda não confirmado (ver docs/content-gaps.md).
  completeness?: ContentCompleteness;
}

export interface CreationItem extends CreationItemDef {
  instanceId: string; // ID único por instância arrastável (ex: "Adaga-0", "Adaga-1")
  // true = item DERIVADO de um grant (origem, Grimório do Mago…). A UI o trata
  // como concedido (não removível); some sozinho quando a escolha é revertida.
  granted?: boolean;
  // ─── Reskin (customização por instância) ──────────────────
  // Nome/descrição próprios desta instância na mochila de UM personagem.
  // Moram aqui, na INSTÂNCIA, e nunca em CreationItemDef: o catálogo
  // (CREATION_ITEMS) é compartilhado por todos os personagens e não pode ser
  // tocado. `name` continua sendo a chave de resolução contra o catálogo — por
  // isso o reskin SOBREPÕE (na exibição) em vez de substituir, e apagar o
  // campo devolve o item ao original sem precisar guardar o valor antigo.
  // Nada de mecânica entra aqui: dano, defesa, traits e grants seguem do
  // catálogo. Ver itemDisplayName/itemDisplayDescription.
  customName?: string;
  customDescription?: string;
}

// Indexado pelo nome exato usado em Class.initialEquipment
const BASE_ITEMS: Record<string, CreationItemDef> = {
  // ── Armas ─────────────────────────────────────────────────

  // NOTA: "Faca", "Machado Grande" e "Cajado" (arma) são itens PRÓPRIOS deste
  // projeto — não existem no livro (não confundir "Cajado" com o esotérico
  // "Cajado Arcano", cadastrado abaixo). Mantidos como estão (referenciados por
  // nome em Class.initialEquipment) — ver docs/itens-gaps-engine.md.
  "Faca": {
    name: "Faca", category: "weapon", weaponCategory: "simples", weight: 0.3, price: "5 TO",
    damage: "1d4 perf", equipSlot: "mainHand", traits: ["leve", "arremesso"],
    groups: ["melee"],
    description: "Ferramenta multiuso e arma de emergência para inventores.",
  },
  "Machado Grande": {
    name: "Machado Grande", category: "weapon", weaponCategory: "marcial", weight: 4, price: "70 TO",
    damage: "2d6 cort", equipSlot: "mainHand", traits: ["duas-maos"],
    groups: ["melee", "axes-and-hammers"],
    description: "Arma de duas mãos devastadora. Favorita dos bárbaros.",
  },
  "Cajado": {
    name: "Cajado", category: "weapon", weaponCategory: "simples", weight: 2, price: "10 TO",
    damage: "1d6/1d8 cont", equipSlot: "mainHand", traits: ["versatil"],
    groups: ["melee"],
    description: "Bordão de madeira. Foco arcano para magos e druidas. Pode ser usado a 1 ou 2 mãos.",
  },

  // ── Armas (livro, Cap. 6 — 06-armas.md) ────────────────────
  "Adaga": {
    name: "Adaga", category: "weapon", weaponCategory: "simples", weight: 0.5, price: "2 TO",
    damage: "1d4 perf", critMargin: 19, equipSlot: "mainHand", traits: ["leve", "finesse", "arremesso"],
    groups: ["melee", "finesse"], spaces: 1,
    description: "Faca afiada favorita de ladrões e assassinos (+5 em Ladinagem para ocultá-la). Pode usar DES em vez de FOR nos testes de ataque. Pode ser arremessada.",
  },
  "Espada Curta": {
    name: "Espada Curta", category: "weapon", weaponCategory: "simples", weight: 1, price: "10 TO",
    damage: "1d6 perf", critMargin: 19, equipSlot: "mainHand", traits: ["leve"],
    groups: ["melee"], spaces: 1,
    description: "O tipo mais comum de espada, usada por guardas ou como arma secundária de guerreiros. Mede entre 40 e 50cm.",
  },
  "Foice": {
    name: "Foice", category: "weapon", weaponCategory: "simples", weight: 0.7, price: "4 TO",
    damage: "1d6 cort", critMultiplier: 3, equipSlot: "mainHand", traits: ["leve"],
    groups: ["melee"], spaces: 1,
    description: "Originalmente um instrumento agrícola, consiste de uma lâmina curva presa a um cabo de madeira. Arma tradicional de druidas.",
  },
  "Clava": {
    name: "Clava", category: "weapon", weaponCategory: "simples", weight: 2, price: "0 TO",
    damage: "1d6 cont", equipSlot: "mainHand",
    groups: ["melee"], spaces: 1,
    description: "Pedaço de madeira empunhado como arma, usado por bárbaros ou criaturas brutais, ou como arma improvisada. Fácil de conseguir, preço zero.",
  },
  "Lança": {
    name: "Lança", category: "weapon", weaponCategory: "simples", weight: 1.5, price: "2 TO",
    damage: "1d6 perf", equipSlot: "mainHand", traits: ["arremesso"],
    groups: ["melee", "azagaias-lancas-tridentes"], spaces: 1, tags: ["ferramenta-pesada"],
    description: "Haste de madeira com ponta afiada, natural ou metálica. Comum entre orcs, kobolds e trogloditas. Pode ser arremessada.",
  },
  "Maça": {
    name: "Maça", category: "weapon", weaponCategory: "simples", weight: 2.5, price: "12 TO",
    damage: "1d8 cont", equipSlot: "mainHand",
    groups: ["melee"], spaces: 1, tags: ["ferramenta-pesada"],
    description: "Bastão com peso cheio de protuberâncias na ponta, usada por clérigos que fazem votos de não derramar sangue.",
  },
  "Bordão": {
    name: "Bordão", category: "weapon", weaponCategory: "simples", weight: 2, price: "0 TO",
    damage: "1d6/1d6 cont", equipSlot: "mainHand", traits: ["duas-maos", "dupla"],
    groups: ["melee"], spaces: 2,
    description: "Cajado apreciado por viajantes e camponeses por sua praticidade e preço zero. É uma arma dupla.",
  },
  "Pique": {
    name: "Pique", category: "weapon", weaponCategory: "simples", weight: 3, price: "2 TO",
    damage: "1d8 perf", equipSlot: "mainHand", traits: ["duas-maos", "alongada"],
    groups: ["melee"], spaces: 2,
    description: "Essencialmente uma lança muito longa. É uma arma alongada.",
  },
  "Tacape": {
    name: "Tacape", category: "weapon", weaponCategory: "simples", weight: 3, price: "0 TO",
    damage: "1d10 cont", equipSlot: "mainHand", traits: ["duas-maos"],
    groups: ["melee"], spaces: 2,
    description: "Versão maior e/ou com pregos de uma clava. Usado por bárbaros e humanoides bestiais.",
  },
  "Azagaia": {
    name: "Azagaia", category: "weapon", weaponCategory: "simples", weight: 1, price: "1 TO",
    // `arremesso` junto de `distancia`: é a única arma do catálogo que ataca à
    // distância SENDO arremessada — e por isso soma Força no dano, ao contrário
    // de arco/besta/funda. Ver engine/weaponDamage.ts.
    damage: "1d6 perf", equipSlot: "mainHand", traits: ["distancia", "arremesso"],
    groups: ["ranged", "azagaias-lancas-tridentes"], spaces: 1,
    description: "Lança leve e flexível própria para arremesso, alcance médio. Pode ser usada corpo a corpo, mas sofre –5 no teste de ataque.",
  },
  "Besta Leve": {
    name: "Besta Leve", category: "weapon", weaponCategory: "simples", weight: 3, price: "35 TO",
    damage: "1d8 perf", critMargin: 19, equipSlot: "mainHand", traits: ["distancia"],
    groups: ["ranged"], spaces: 1,
    description: "Arco montado sobre coronha de madeira com gatilho, dispara virotes com grande potência. Recarregar é ação de movimento.",
  },
  "Funda": {
    name: "Funda", category: "weapon", weaponCategory: "simples", weight: 0.2, price: "0 TO",
    damage: "1d4 cont", equipSlot: "mainHand", traits: ["distancia"],
    groups: ["ranged"], spaces: 1,
    description: "Tira de couro para arremessar pedras. Sem munição adequada pode disparar pedras comuns com dano reduzido em um passo. Aplica FOR ao dano (diferente de outras armas de disparo). Recarregar é ação de movimento.",
  },
  "Arco Curto": {
    name: "Arco Curto", category: "weapon", weaponCategory: "simples", weight: 1, price: "30 TO",
    damage: "1d6 perf", critMultiplier: 3, equipSlot: "rangedWeapon", traits: ["distancia", "duas-maos"],
    groups: ["ranged"], spaces: 2,
    description: "Arma antiga e comum, usada primariamente para caça, mas também como arma de guerra. Pode ser usado montado.",
  },

  "Machadinha": {
    name: "Machadinha", category: "weapon", weaponCategory: "marcial", weight: 1, price: "6 TO",
    damage: "1d6 cort", critMultiplier: 3, equipSlot: "mainHand", traits: ["leve", "arremesso"],
    groups: ["melee", "axes-and-hammers"], spaces: 1,
    description: "Ferramenta útil para cortar madeira e também inimigos. Pode ser arremessada.",
  },
  "Cimitarra": {
    name: "Cimitarra", category: "weapon", weaponCategory: "marcial", weight: 1.5, price: "15 TO",
    damage: "1d6 cort", critMargin: 18, equipSlot: "mainHand", traits: ["finesse"],
    groups: ["melee", "finesse"], spaces: 1,
    description: "Espada com lâmina curva e muito afiada. É uma arma ágil.",
  },
  "Espada Longa": {
    name: "Espada Longa", category: "weapon", weaponCategory: "marcial", weight: 1.5, price: "15 TO",
    damage: "1d8 cort", critMargin: 19, equipSlot: "mainHand",
    groups: ["melee"], spaces: 1,
    description: "Arma típica de soldados e guerreiros, espada de dois gumes com lâmina reta entre 80cm e 1m.",
  },
  "Florete": {
    name: "Florete", category: "weapon", weaponCategory: "marcial", weight: 1, price: "20 TO",
    damage: "1d6 perf", critMargin: 18, equipSlot: "mainHand", traits: ["finesse"],
    groups: ["melee", "finesse"], spaces: 1,
    description: "Lâmina leve e fina que torna a arma muito precisa. É uma arma ágil.",
  },
  "Machado de Batalha": {
    name: "Machado de Batalha", category: "weapon", weaponCategory: "marcial", weight: 2.5, price: "10 TO",
    damage: "1d8 cort", critMultiplier: 3, equipSlot: "mainHand",
    groups: ["melee", "axes-and-hammers"], spaces: 1,
    description: "Adaptado do machado de lenhador, não serve para cortar árvores, mas causa ferimentos terríveis.",
  },
  "Mangual": {
    name: "Mangual", category: "weapon", weaponCategory: "marcial", weight: 2, price: "8 TO",
    damage: "1d8 cont", equipSlot: "mainHand", traits: ["versatil"],
    groups: ["melee"], spaces: 1,
    description: "Haste metálica ligada a uma corrente com esfera de aço na ponta, pode se enroscar na arma do adversário. Versátil: +2 em testes para desarmar.",
  },
  "Martelo de Guerra": {
    name: "Martelo de Guerra", category: "weapon", weaponCategory: "marcial", weight: 3, price: "12 TO",
    damage: "1d8 cont", critMultiplier: 3, equipSlot: "mainHand",
    groups: ["melee", "axes-and-hammers"], spaces: 1,
    description: "Ferramenta adaptada para combate, arma favorita de quase todos os anões que não usam machados.",
  },
  "Picareta": {
    name: "Picareta", category: "weapon", weaponCategory: "marcial", weight: 2.5, price: "8 TO",
    damage: "1d6 perf", critMultiplier: 4, equipSlot: "mainHand",
    groups: ["melee", "axes-and-hammers"], spaces: 1,
    description: "Usada por mineradores para quebrar pedras com facilidade. Imagine o que pode fazer com carne e osso.",
  },
  "Tridente": {
    name: "Tridente", category: "weapon", weaponCategory: "marcial", weight: 2, price: "15 TO",
    damage: "1d8 perf", equipSlot: "mainHand", traits: ["versatil", "arremesso"],
    groups: ["melee", "azagaias-lancas-tridentes"], spaces: 1,
    description: "Lança de três pontas, favorita de povos marinhos e gladiadores, própria para prender as pernas do oponente. Versátil: +2 para derrubar. Pode ser arremessado.",
  },
  "Alabarda": {
    name: "Alabarda", category: "weapon", weaponCategory: "marcial", weight: 4, price: "10 TO",
    damage: "1d10 cort/perf", critMultiplier: 3, equipSlot: "mainHand", traits: ["duas-maos", "alongada"],
    groups: ["melee"], spaces: 2,
    description: "Haste de madeira com 2m de comprimento e lâmina de machado na ponta. É uma arma alongada.",
  },
  "Alfange": {
    name: "Alfange", category: "weapon", weaponCategory: "marcial", weight: 3, price: "75 TO",
    damage: "2d4 cort", critMargin: 18, equipSlot: "mainHand", traits: ["duas-maos"],
    groups: ["melee"], spaces: 2,
    description: "Versão maior da cimitarra, espada de lâmina larga e curva bastante usada por guerreiros do Deserto da Perdição.",
  },
  "Gadanho": {
    name: "Gadanho", category: "weapon", weaponCategory: "marcial", weight: 3.5, price: "18 TO",
    damage: "2d4 cort", critMultiplier: 4, equipSlot: "mainHand", traits: ["duas-maos"],
    groups: ["melee"], spaces: 2,
    description: "Ferramenta agrícola, versão maior da foice para uso com duas mãos. Criada para ceifar cereais, mas também ceifa vidas.",
  },
  "Lança Montada": {
    name: "Lança Montada", category: "weapon", weaponCategory: "marcial", weight: 3, price: "10 TO",
    damage: "1d8 perf", critMultiplier: 3, equipSlot: "mainHand", traits: ["duas-maos", "alongada"],
    groups: ["melee"], spaces: 2,
    description: "Arma alongada. Se montado, pode ser usada com apenas uma mão. Em investida montada, causa +2d8 de dano (dados extras não multiplicam no crítico).",
  },
  "Machado de Guerra": {
    name: "Machado de Guerra", category: "weapon", weaponCategory: "marcial", weight: 5, price: "20 TO",
    damage: "1d12 cort", critMultiplier: 3, equipSlot: "mainHand", traits: ["duas-maos"],
    groups: ["melee", "axes-and-hammers"], spaces: 2,
    description: "Imenso machado de lâmina dupla, uma das armas mais perigosas que existem.",
  },
  "Montante": {
    name: "Montante", category: "weapon", weaponCategory: "marcial", weight: 4, price: "50 TO",
    damage: "2d6 cort", critMargin: 19, equipSlot: "mainHand", traits: ["duas-maos"],
    groups: ["melee"], spaces: 2,
    description: "Enorme e pesada, espada de 1,5m de comprimento, uma arma poderosa.",
  },
  "Arco Longo": {
    name: "Arco Longo", category: "weapon", weaponCategory: "marcial", weight: 2, price: "100 TO",
    damage: "1d8 perf", critMultiplier: 3, equipSlot: "rangedWeapon", traits: ["distancia", "duas-maos"],
    groups: ["ranged"], spaces: 2,
    description: "Arco reforçado do tamanho de uma pessoa, primariamente arma de guerra. Aplica FOR ao dano (ao contrário de outras armas de disparo), mas não pode ser usado montado.",
  },
  "Besta Pesada": {
    name: "Besta Pesada", category: "weapon", weaponCategory: "marcial", weight: 5, price: "50 TO",
    damage: "1d12 perf", critMargin: 19, equipSlot: "rangedWeapon", traits: ["distancia", "duas-maos"],
    groups: ["ranged"], spaces: 2,
    description: "Versão maior e mais potente da besta leve. Recarregar é uma ação padrão.",
  },

  "Chicote": {
    name: "Chicote", category: "weapon", weight: 1, price: "2 TO",
    weaponCategory: "exotica",
    damage: "1d3 cort", equipSlot: "mainHand", traits: ["finesse", "versatil"],
    groups: ["melee"], spaces: 1,
    description: "Ataca inimigos a até 4,5m e pode se enroscar nas mãos, pernas ou armas do adversário. Arma ágil e versátil: +2 para derrubar ou desarmar.",
  },
  "Espada Bastarda": {
    name: "Espada Bastarda", category: "weapon", weight: 2, price: "35 TO",
    weaponCategory: "exotica",
    damage: "1d10/1d12 cort", critMargin: 19, equipSlot: "mainHand", traits: ["adaptavel"],
    groups: ["melee"], spaces: 1,
    description: "Maior e mais pesada que a espada longa, tradicionalmente usada pelos cavaleiros de Bielefeld. Arma adaptável; grande demais para uma mão sem treinamento especial (por isso exótica), mas pode ser usada como arma marcial de duas mãos.",
  },
  "Katana": {
    name: "Katana", category: "weapon", weight: 1.5, price: "100 TO",
    weaponCategory: "exotica",
    damage: "1d8/1d10 cort", critMargin: 19, equipSlot: "mainHand", traits: ["adaptavel", "finesse"],
    groups: ["melee", "finesse", "katana"], spaces: 1,
    description: "Espada tradicional do samurai, lâmina levemente curva e um só gume. Adaptável e ágil; grande demais para uma mão sem treinamento especial (por isso exótica), mas pode ser usada como arma marcial de duas mãos.",
  },
  "Machado Anão": {
    name: "Machado Anão", category: "weapon", weight: 3, price: "30 TO",
    weaponCategory: "exotica",
    damage: "1d10 cort", critMultiplier: 3, equipSlot: "mainHand",
    groups: ["melee", "axes-and-hammers"], spaces: 1,
    description: "Arma preferida de onze entre dez guerreiros anões. Grande demais para uma mão sem treinamento especial (por isso exótica), mas pode ser usado como arma marcial de duas mãos.",
  },
  "Corrente de Espinhos": {
    name: "Corrente de Espinhos", category: "weapon", weight: 3, price: "25 TO",
    weaponCategory: "exotica",
    damage: "2d4/2d4 cort", critMargin: 19, equipSlot: "mainHand", traits: ["finesse", "dupla", "versatil", "duas-maos"],
    groups: ["melee"], spaces: 2,
    description: "Ataca inimigos a até 4,5m e pode se enroscar nas mãos, pernas ou armas do adversário. Arma ágil, dupla e versátil: +2 para derrubar ou desarmar.",
  },
  "Machado Táurico": {
    name: "Machado Táurico", category: "weapon", weight: 6, price: "50 TO",
    weaponCategory: "exotica",
    damage: "2d8 cort", critMultiplier: 3, equipSlot: "mainHand", traits: ["desbalanceada", "duas-maos"],
    groups: ["melee", "axes-and-hammers"], spaces: 2,
    description: "Haste comprida com lâmina extremamente grossa na ponta, arma ancestral dos minotauros. Arma desbalanceada; grande demais para uso sem treinamento especial (por isso exótica).",
  },
  "Rede": {
    name: "Rede", category: "weapon", weight: 2, price: "20 TO",
    weaponCategory: "exotica",
    equipSlot: "mainHand", traits: ["distancia"],
    groups: ["ranged"], spaces: 1,
    description: "Tem pequenos dentes na trama e uma corda para controlar inimigos presos. Ao acertar, não causa dano: a vítima fica enredada (deslocamento reduzido à metade, não pode correr nem investir, –2 na Defesa e em testes de ataque). Segurando a corda, você pode fazer teste de Força oposto como reação quando a vítima se move. A vítima se solta com ação completa e teste de Força ou Acrobacia (CD 20). A rede tem 5 pontos de vida e só pode ser usada contra criaturas no máximo uma categoria de tamanho maior que você.",
  },

  "Pistola": {
    name: "Pistola", category: "weapon", weight: 1.5, price: "250 TO",
    weaponCategory: "fogo",
    damage: "2d6 perf", critMargin: 19, critMultiplier: 3, equipSlot: "mainHand", traits: ["leve", "distancia"],
    groups: ["ranged", "firearms"], spaces: 1,
    description: "A arma de fogo mais comum. Recarregar é uma ação padrão.",
  },
  "Mosquete": {
    name: "Mosquete", category: "weapon", weight: 4.5, price: "500 TO",
    weaponCategory: "fogo",
    damage: "2d8 perf", critMargin: 19, critMultiplier: 3, equipSlot: "rangedWeapon", traits: ["duas-maos", "distancia"],
    groups: ["ranged", "firearms"], spaces: 2,
    description: "Arma de fogo de uso difícil, mas com poder devastador. Recarregar é uma ação padrão.",
  },

  "Balas": {
    name: "Balas", category: "gear", weight: 1, price: "20 TO",
    equipSlot: "none", spaces: 1,
    description: "Bolsa com 20 balas (pequenas esferas de chumbo) e pólvora, para pistola ou mosquete. Recarregar é uma ação padrão.",
  },
  "Flechas": {
    name: "Flechas", category: "gear", weight: 1, price: "1 TO",
    equipSlot: "none", spaces: 1,
    description: "Aljava com 20 flechas de haste de madeira, ponta metálica e penas, para arcos. Recarregar é uma ação livre.",
  },
  "Pedras": {
    name: "Pedras", category: "gear", weight: 1, price: "0.5 TO",
    equipSlot: "none", spaces: 1,
    description: "Saco de couro com 20 pedras polidas, para funda. Recarregar é uma ação de movimento.",
  },
  "Virotes": {
    name: "Virotes", category: "gear", weight: 1, price: "2 TO",
    equipSlot: "none", spaces: 1,
    description: "Aljava com 20 setas de madeira, para bestas. Recarregar besta leve é ação de movimento; recarregar besta pesada é ação padrão.",
  },

  // ── Armaduras ─────────────────────────────────────────────

  "Roupa Comum": {
    name: "Roupa Comum", category: "armor", weight: 0, price: "1 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Roupas simples sem proteção. Usadas por bárbaros e druidas.",
  },
  "Roupa de Artista": {
    name: "Roupa de Artista", category: "armor", weight: 0.5, price: "20 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Trajes chamativos e confortáveis. Essenciais para o bardo.",
  },
  // NOTA: "Vestes de Mago" é item PRÓPRIO deste projeto — o livro tem "Robe
  // de Mago" (vestuário, +1 Misticismo), cadastrado abaixo como item distinto.
  // Mantido como está (referenciado por nome) — ver docs/itens-gaps-engine.md.
  "Vestes de Mago": {
    name: "Vestes de Mago", category: "armor", weight: 0.5, price: "10 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Mantos e túnicas de tecido encantado. Não interferem na conjuração.",
  },
  // NOTA: "Couro Reforçado" é um item PRÓPRIO deste projeto — não existe no
  // livro (que só tem Couro Batido como armadura leve reforçada). Mantido
  // como está (referenciado por nome) — ver docs/itens-gaps-engine.md.
  "Couro Reforçado": {
    name: "Couro Reforçado", category: "armor", weight: 8, price: "50 TO",
    defenseBonus: 3, armorPenalty: 1, armorCategory: "leve", equipSlot: "body",
    description: "Couro com placas de metal. Equilíbrio entre proteção e mobilidade.",
  },

  // ── Armaduras e escudos (livro, Cap. 6 — 03-armaduras-escudos.md) ──
  "Armadura Acolchoada": {
    name: "Armadura Acolchoada", category: "armor", weight: 5, price: "5 TO",
    defenseBonus: 1, armorPenalty: 0, armorCategory: "leve", equipSlot: "body", spaces: 2,
    description: "Túnica almofadada feita em linho ou lã. É a armadura mais leve, mas protege todo o corpo, fornecendo +2 em Fortitude.",
  },
  "Armadura de Couro": {
    name: "Armadura de Couro", category: "armor", weight: 6, price: "20 TO",
    defenseBonus: 2, armorPenalty: 0, armorCategory: "leve", equipSlot: "body", spaces: 2,
    description: "O peitoral desta armadura é feito de couro curtido em óleo fervente, para ficar mais rígido, enquanto as demais partes são feitas de couro flexível.",
  },
  "Couro Batido": {
    name: "Couro Batido", category: "armor", weight: 7, price: "35 TO",
    defenseBonus: 3, armorPenalty: 1, armorCategory: "leve", equipSlot: "body", spaces: 2,
    description: "Versão mais pesada da armadura de couro, reforçada com rebites de metal.",
  },
  "Gibão de Peles": {
    name: "Gibão de Peles", category: "armor", weight: 7, price: "25 TO",
    defenseBonus: 4, armorPenalty: 3, armorCategory: "leve", equipSlot: "body", spaces: 2,
    description: "Usada principalmente por bárbaros e selvagens, esta armadura é formada por várias camadas de peles e couro de animais.",
  },
  "Couraça": {
    name: "Couraça", category: "armor", weight: 8, price: "500 TO",
    defenseBonus: 5, armorPenalty: 4, armorCategory: "leve", equipSlot: "body", spaces: 2,
    description: "A mais robusta das armaduras leves, formada por uma placa metálica que protege o peito e as costas, presa sobre um casaco de couro.",
  },
  "Brunea": {
    name: "Brunea", category: "armor", weight: 15, price: "50 TO",
    defenseBonus: 5, armorPenalty: 2, armorCategory: "pesada", equipSlot: "body", spaces: 5,
    description: "Colete de couro coberto com plaquetas de metal sobrepostas, como escamas de um peixe. Por ser barata de produzir, é a armadura mais utilizada no Reinado por soldados de infantaria e guardas de castelo.",
  },
  "Cota de Malha": {
    name: "Cota de Malha", category: "armor", weight: 18, price: "150 TO",
    defenseBonus: 6, armorPenalty: 2, armorCategory: "pesada", equipSlot: "body", spaces: 5,
    description: "Longa veste de anéis metálicos interligados, formando uma malha flexível e resistente, que vai até os joelhos.",
  },
  "Loriga Segmentada": {
    name: "Loriga Segmentada", category: "armor", weight: 20, price: "250 TO",
    defenseBonus: 7, armorPenalty: 3, armorCategory: "pesada", equipSlot: "body", spaces: 5,
    description: "Composta por tiras horizontais de metal, esta armadura pesada é muito utilizada por legionários do Império de Tauron.",
  },
  "Meia Armadura": {
    name: "Meia Armadura", category: "armor", weight: 22, price: "600 TO",
    defenseBonus: 8, armorPenalty: 4, armorCategory: "pesada", equipSlot: "body", spaces: 5,
    description: "Uma cota de malha reforçada com placas de metal.",
  },
  "Armadura Completa": {
    name: "Armadura Completa", category: "armor", weight: 25, price: "3000 TO",
    defenseBonus: 10, armorPenalty: 5, armorCategory: "pesada", equipSlot: "body", spaces: 5,
    description: "A mais forte e pesada das armaduras, formada por placas de metal forjadas e encaixadas de modo a cobrir o corpo inteiro. Inclui uma túnica acolchoada para ser usada sob as placas. Correias e fivelas distribuem o peso da armadura pelo corpo inteiro. Precisa ser feita sob medida para cada usuário; um ferreiro cobra T$ 200 para adaptar uma armadura completa a um novo usuário.",
  },
  "Escudo Leve": {
    name: "Escudo Leve", category: "shield", weight: 3, price: "5 TO",
    defenseBonus: 1, armorPenalty: 1, armorCategory: "escudo", equipSlot: "offHand", spaces: 1,
    description: "Tipicamente feito de madeira, este escudo é amarrado no antebraço, deixando a mão livre. O usuário pode carregar um objeto na mão do escudo, mas não manusear uma arma.",
  },
  "Escudo Pesado": {
    name: "Escudo Pesado", category: "shield", weight: 6, price: "15 TO",
    defenseBonus: 2, armorPenalty: 2, armorCategory: "escudo", equipSlot: "offHand", spaces: 2,
    description: "Normalmente feito de aço, este escudo é preso ao antebraço e também deve ser empunhado com firmeza, impedindo o usuário de usar aquela mão.",
  },

  // ── Equipamento Geral ─────────────────────────────────────

  "Grimório": {
    name: "Grimório", category: "gear", weight: 1.5, price: "25 TO",
    equipSlot: "offHand", traits: ["foco"],
    description: "Livro encadernado onde o mago registra seus feitiços. Imprescindível.",
  },
  "Símbolo Sagrado": {
    name: "Símbolo Sagrado", category: "gear", weight: 0.5, price: "10 TO",
    equipSlot: "offHand", traits: ["holy-symbol", "foco"],
    description: "Amuleto ou emblema da divindade do personagem. Foco para magias divinas — ativa os poderes concedidos da Devoção.",
  },
  "Instrumento Musical": {
    name: "Instrumento Musical", category: "gear", weight: 2, price: "20 TO",
    equipSlot: "offHand", traits: ["foco"],
    description: "Alaúde, flauta ou outro instrumento. Foco para a magia bardesca.",
  },
  "Ferramentas de Artífice": {
    name: "Ferramentas de Artífice", category: "gear", weight: 5, price: "50 TO",
    equipSlot: "none",
    description: "Kit completo para criação e reparo de dispositivos mecânicos.",
  },
  // NOTA: "Flechas (20)" é uma entrada DUPLICADA/legada — o livro já é coberto
  // pela entrada "Flechas" (munição de armas, seção Armas acima, T$ 1). Mantida
  // por compatibilidade com referências existentes — ver docs/itens-gaps-engine.md.
  "Flechas (20)": {
    name: "Flechas (20)", category: "gear", weight: 1, price: "2 TO",
    equipSlot: "none",
    description: "Molho de 20 flechas de madeira com ponta de ferro para arco.",
  },
  "Mochila": {
    name: "Mochila", category: "gear", weight: 1, price: "10 TO",
    equipSlot: "none",
    description: "Mochila de couro para carregar o equipamento de aventureiro.",
  },
  "Saco de Dormir": {
    name: "Saco de Dormir", category: "gear", weight: 2, price: "1 TO",
    equipSlot: "none",
    description: "Acampamento básico para descanso. Item fixo do kit inicial.",
  },
  "Traje de Viajante": {
    name: "Traje de Viajante", category: "armor", weight: 1, price: "10 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Inclui botas, calças ou saias, cinto, camisa de linho e capa com capuz. A roupa padrão de aventureiros. Item fixo do kit inicial (sem proteção).",
  },

  // ── Itens de Origem ───────────────────────────────────────

  "Roupa Fina": {
    name: "Roupa Fina", category: "armor", weight: 0.5, price: "50 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Trajes elegantes de nobreza. Concedem vantagem em testes de Nobreza.",
  },
  "Roupas Escuras": {
    name: "Roupas Escuras", category: "armor", weight: 0.5, price: "15 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Vestes discretas e sombrias, ideais para trabalho noturno.",
  },
  "Ferramentas de Ladrão": {
    name: "Ferramentas de Ladrão", category: "gear", weight: 0.5, price: "25 TO",
    equipSlot: "none",
    description: "Kit de ganchos, gazuas e espelhos para arrombamento e armadilhas.",
  },

  // Itens citados pelas origens que o livro lista sem tabela própria (são cor
  // local, não equipamento com regra). Peso/preço seguem o item análogo mais
  // próximo do catálogo — por isso `completeness: "partial"`: nenhum deles
  // alimenta cálculo além da carga. Ver docs/content-gaps.md.

  "Traje de Sacerdote": {
    name: "Traje de Sacerdote", category: "armor", weight: 1, price: "10 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Túnica, estola e cíngulo nas cores da sua igreja. Identifica você como membro do clero à primeira vista.",
    completeness: "partial",
  },
  "Traje Típico": {
    name: "Traje Típico", category: "armor", weight: 1, price: "10 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "As roupas da sua terra natal, exóticas para quem mora aqui. Chamam atenção — para o bem e para o mal.",
    completeness: "partial",
  },
  "Uniforme Militar": {
    name: "Uniforme Militar", category: "armor", weight: 1, price: "20 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Farda de gala do exército em que você serviu: casaco, calças e botas nas cores da tropa. Sem valor de proteção.",
    completeness: "partial",
  },
  "Insígnia Militar": {
    name: "Insígnia Militar", category: "gear", weight: 0, price: "5 TO",
    equipSlot: "none", spaces: 0,
    description: "Broche, medalha ou galão do exército em que você serviu. Prova de patente para quem reconhece a heráldica.",
    completeness: "partial",
  },
  "Avental": {
    name: "Avental", category: "gear", weight: 0.5, price: "1 TO",
    equipSlot: "body", spaces: 1,
    description: "Avental de couro ou pano grosso, manchado de anos de serviço na cozinha ou na oficina.",
    completeness: "partial",
  },
  "Panela": {
    name: "Panela", category: "gear", weight: 1, price: "2 TO",
    equipSlot: "none", spaces: 1,
    description: "Panela de ferro fundido, funda o bastante para uma refeição de grupo. Serve de caldeirão improvisado — e de elmo, em último caso.",
    completeness: "partial",
  },
  "Joia de Família": {
    name: "Joia de Família", category: "gear", weight: 0, price: "100 TO",
    equipSlot: "colar", kind: "necklace", spaces: 0, tier: "incomum",
    description: "Peça herdada de gerações da sua casa. Vale bem mais pelo nome gravado nela do que pelo metal.",
    completeness: "partial",
  },
  "Baralho": {
    name: "Baralho", category: "gear", weight: 0.1, price: "2 TO",
    equipSlot: "none", spaces: 1,
    description: "Maço de cartas gastas nas pontas, para jogatina, adivinhação de feira ou truques de mão.",
    completeness: "partial",
  },
  "Três Bolas Coloridas": {
    name: "Três Bolas Coloridas", category: "gear", weight: 0.5, price: "2 TO",
    equipSlot: "none", spaces: 1,
    description: "Trio de bolas de pano pintadas, o básico de qualquer malabarista de rua.",
    completeness: "partial",
  },
  "Kit de Fogo": {
    name: "Kit de Fogo", category: "gear", weight: 0.5, price: "2 TO",
    equipSlot: "none", spaces: 1,
    description: "Pederneira, isqueiro de aço e um punhado de estopa seca. Acender uma fogueira sem ele exige um teste de Sobrevivência.",
    completeness: "partial",
  },
  "Bússola": {
    name: "Bússola", category: "gear", weight: 0.2, price: "50 TO",
    equipSlot: "none", spaces: 1,
    description: "Agulha imantada sobre uma rosa dos ventos, protegida por tampa de latão. Aponta sempre para o norte de Arton.",
    completeness: "partial",
  },
  // Gladiador: dois nomes temáticos para a MESMA armadura — ambas com as
  // estatísticas de Couraça (o livro só troca a cor local). Duas entradas em
  // vez de um alias porque a escolha entre elas é do jogador, e o nome que
  // ele escolheu precisa aparecer na ficha.
  "Peitoral de Bronze": {
    name: "Peitoral de Bronze", category: "armor", weight: 8, price: "500 TO",
    defenseBonus: 5, armorPenalty: 4, armorCategory: "leve", equipSlot: "body", spaces: 2,
    description: "Placa de bronze polido sobre o peito e as costas, do tipo que os campeões da arena usam para brilhar sob o sol. Mesmas estatísticas de uma couraça.",
  },
  "Armadura de Gladiador": {
    name: "Armadura de Gladiador", category: "armor", weight: 8, price: "500 TO",
    defenseBonus: 5, armorPenalty: 4, armorCategory: "leve", equipSlot: "body", spaces: 2,
    description: "Conjunto de placas e correias de arena — ombreira, protetor de braço e cinturão de couro cravejado. Feito tanto para proteger quanto para o espetáculo. Mesmas estatísticas de uma couraça.",
  },
  // Capanga: o +2 em Intimidação NÃO vive aqui — fica no grant da própria
  // origem, para valer igual tendo o jogador escolhido o adereço ou a
  // tatuagem (que não é item). Ver origins.ts, `capanga:marca`.
  "Adereço de Gangue": {
    name: "Adereço de Gangue", category: "gear", weight: 0, price: "5 TO",
    equipSlot: "colar", kind: "necklace", spaces: 0,
    description: "Bandana, corrente ou dente pendurado no pescoço nas cores da sua turma. Quem é da rua reconhece de longe.",
    completeness: "partial",
  },
  "Anel de Sinete": {
    name: "Anel de Sinete", category: "gear", weight: 0, price: "50 TO",
    equipSlot: "anel1", kind: "ring", spaces: 0,
    description: "Anel com o brasão da sua família em relevo, usado para lacrar cartas. Vale como prova de linhagem para quem conhece o símbolo.",
    completeness: "partial",
  },
  "Manto Cerimonial": {
    name: "Manto Cerimonial", category: "gear", weight: 1, price: "50 TO",
    equipSlot: "body", spaces: 1,
    description: "Manto pesado, bordado com os símbolos da tradição da sua família. Vestido nas ocasiões em que o nome importa mais que a pessoa.",
    completeness: "partial",
  },
  // Utensílios do Taverneiro: armas de verdade (dano de clava), mas SEM
  // `weaponCategory` (são improvisadas) e com a tag `exclusivo`, que os tira
  // de QUALQUER pool aberta — inclusive de queries amplas como a Herança do
  // Herdeiro (`{ entity: "item", maxPrice: 1000 }`). Só chegam ao jogador por
  // itemId nomeado, na escolha do Taverneiro.
  "Rolo de Macarrão": {
    name: "Rolo de Macarrão", category: "weapon", weight: 1, price: "1 TO",
    damage: "1d6 cont", equipSlot: "mainHand",
    groups: ["melee"], spaces: 1, tags: ["exclusivo"],
    description: "Cilindro de madeira maciça para abrir massa. Nas mãos de um taverneiro irritado, uma clava perfeitamente respeitável.",
    completeness: "partial",
  },
  "Martelo de Carne": {
    name: "Martelo de Carne", category: "weapon", weight: 1, price: "1 TO",
    damage: "1d6 cont", equipSlot: "mainHand",
    groups: ["melee"], spaces: 1, tags: ["exclusivo"],
    description: "Maço de cozinha com face serrilhada, feito para amaciar carne. Funciona igualmente bem na carne de quem não pagou a conta.",
    completeness: "partial",
  },

  // ── Itens Gerais (livro, Cap. 6 — 04-itens-gerais.md) ──────
  // 1. Equipamento de Aventura
  "Água Benta": {
    name: "Água Benta", category: "gear", weight: 0.5, price: "10 TO",
    equipSlot: "none", spaces: 0.5,
    description: "Água sagrada produzida com a magia Abençoar Alimentos. Como ação padrão, você a arremessa contra um morto-vivo, demônio ou diabo em alcance curto (é inofensiva contra outras criaturas), causando 2d10 pontos de dano de luz (Reflexos CD Sabedoria reduz à metade).",
  },
  "Algemas": {
    name: "Algemas", category: "gear", weight: 1, price: "15 TO",
    equipSlot: "none", spaces: 1,
    description: "Par de algemas de metal para criaturas Médias. Prender uma criatura que não esteja indefesa exige empunhar a algema, agarrá-la (veja Manobras de Combate) e vencer um teste de agarrar; você pode prender os dois pulsos (–5 em testes que exijam as mãos, impede conjuração) ou um pulso a um objeto imóvel adjacente. Escapar exige uma ação completa e um teste de Acrobacia (CD 30) ou Força (CD 25), a menos que se possua a chave.",
  },
  "Arpéu": {
    name: "Arpéu", category: "gear", weight: 1, price: "5 TO",
    equipSlot: "none", spaces: 1,
    description: "Gancho de aço amarrado à ponta de uma corda, usado para se fixar em muros, janelas e parapeitos. Prendê-lo exige um teste de Pontaria (CD 15); subir com o auxílio da corda concede +5 em testes de Atletismo.",
  },
  "Bandoleira de Poções": {
    name: "Bandoleira de Poções", category: "gear", weight: 0.5, price: "20 TO",
    equipSlot: "none", spaces: 1,
    description: "Cinto de couro com bolsos para pequenos frascos. Enquanto estiver vestindo a bandoleira, você pode sacar itens alquímicos e poções como uma ação livre.",
  },
  "Barraca": {
    name: "Barraca", category: "gear", weight: 3, price: "10 TO",
    equipSlot: "none", spaces: 1,
    description: "Barraca de lona que conta como um saco de dormir para duas pessoas e concede +2 em testes de Sobrevivência para armar acampamento.",
  },
  "Corda": {
    name: "Corda", category: "gear", weight: 2, price: "1 TO",
    equipSlot: "none", spaces: 1,
    description: "Rolo com 10 metros de corda de cânhamo, o mesmo tipo usado em navios. Concede +5 em testes de Atletismo para descer um buraco ou muro. Dar um nó firme ou especial exige um teste de Destreza (CD 15); arrebentar a corda exige 2 pontos de dano de corte ou uma ação padrão com um teste de Força (CD 20).",
  },
  "Espelho": {
    name: "Espelho", category: "gear", weight: 0.3, price: "10 TO",
    equipSlot: "none", spaces: 1,
    description: "Pequeno espelho de metal polido, útil para observar cantos e fazer sinais de luz, além de manter-se apresentável.",
  },
  "Lampião": {
    name: "Lampião", category: "gear", weight: 1, price: "7 TO",
    equipSlot: "none", spaces: 1,
    description: "Cilindro com alça e duas portinholas que abriga uma chama alimentada a óleo. Acendê-lo é uma ação padrão; iluminado, ilumina um raio com alcance médio. Um frasco de óleo dura uma cena.",
  },
  "Mochila de Aventureiro": {
    name: "Mochila de Aventureiro", category: "gear", weight: 1.5, price: "50 TO",
    equipSlot: "none", spaces: 0,
    description: "Mochila de couro resistente, repleta de bolsos para prender equipamento. Vestir uma mochila de aventureiro aumenta sua capacidade de carga em 2 espaços; ela própria não ocupa espaço.",
  },
  "Óleo": {
    name: "Óleo", category: "gear", weight: 0.3, price: "0.1 TO",
    equipSlot: "none", spaces: 0.5,
    description: "Frasco de óleo inflamável, usado como combustível de lampião. Pode ser arremessado contra uma criatura em alcance curto: se ela sofrer dano de fogo até o fim do seu próximo turno, sofre 1d6 pontos de dano adicional e fica em chamas.",
  },
  "Organizador de Pergaminhos": {
    name: "Organizador de Pergaminhos", category: "gear", weight: 0.5, price: "25 TO",
    equipSlot: "none", spaces: 1,
    description: "Estojo rígido de madeira ou couro. Enquanto estiver vestindo o organizador, você pode sacar pergaminhos como uma ação livre.",
  },
  "Pé de Cabra": {
    name: "Pé de Cabra", category: "gear", weight: 2, price: "2 TO",
    equipSlot: "none", spaces: 1,
    description: "Barra de ferro que concede +5 em testes de Força para arrombar portas, janelas e baús fechados. Pode ser usada como arma, com as estatísticas de uma clava.",
  },
  "Tocha": {
    name: "Tocha", category: "gear", weight: 0.5, price: "0.1 TO",
    equipSlot: "none", spaces: 1,
    description: "Bastão de madeira com combustível na ponta (geralmente trapos embebidos em parafina). Acendê-la é uma ação padrão; ilumina um raio com alcance curto e dura uma cena. Pode ser usada como uma arma simples leve (dano 1d4 de impacto mais 1 de fogo, crítico ×2).",
  },
  "Vara de Madeira": {
    name: "Vara de Madeira", category: "gear", weight: 0.5, price: "0.2 TO",
    equipSlot: "none", spaces: 1,
    description: "Haste de madeira com 3 metros de comprimento, útil para alcançar pontos distantes, mas frágil demais para servir como arma.",
  },

  // 2. Ferramentas
  "Alaúde Élfico": {
    name: "Alaúde Élfico", category: "gear", weight: 1.5, price: "300 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Alaúde feito com madeira de alta qualidade e manufatura delicada, que gera notas vívidas e emocionantes. Enquanto empunhado, permite usar a habilidade Inspiração como uma ação de movimento em vez de padrão. Conta como um instrumento musical.",
  },
  "Coleção de Livros": {
    name: "Coleção de Livros", category: "gear", weight: 3, price: "75 TO",
    equipSlot: "none", spaces: 1,
    description: "Pequena coleção de tomos e tratados sobre um assunto, definido quando o item é comprado ou fabricado. Concede +1 em uma perícia à escolha entre Conhecimento, Guerra, Misticismo, Nobreza ou Religião.",
  },
  "Equipamento de Viagem": {
    name: "Equipamento de Viagem", category: "gear", weight: 3, price: "10 TO",
    equipSlot: "none", spaces: 1,
    description: "Saco de lona com pederneira, panelas e talheres para cozinhar, anzol e linha de pescar, uma pequena pá e outras ferramentas úteis para sobreviver nos ermos (não inclui saco de dormir). Um personagem sem este item sofre –5 em testes de Sobrevivência para fazer um acampamento.",
  },
  "Estojo de Disfarces": {
    name: "Estojo de Disfarces", category: "gear", weight: 1, price: "50 TO",
    equipSlot: "none", spaces: 1,
    description: "Conjunto de cosméticos, tintas para cabelo e próteses simples, como bigodes e narizes falsos. Um personagem sem este item sofre –5 em testes de Enganação para disfarce.",
  },
  "Flauta Mística": {
    name: "Flauta Mística", category: "gear", weight: 0.5, price: "150 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Instrumento delicado, repleto de runas e pequenas gemas místicas. Um bardo que empunhe este item aumenta em +1 a CD para resistir às magias que lançar. Conta como um instrumento musical.",
  },
  "Gazua": {
    name: "Gazua", category: "gear", weight: 0.2, price: "5 TO",
    equipSlot: "none", spaces: 1,
    description: "Barra fina de ferro, com a ponta torta ou em forma de gancho. Um personagem sem este item sofre –5 em testes de Ladinagem para abrir fechaduras.",
  },
  "Instrumentos de Ofício": {
    name: "Instrumentos de Ofício", category: "gear", weight: 2, price: "30 TO",
    equipSlot: "none", spaces: 1,
    description: "Conjunto de ferramentas específico para uma perícia de Ofício — por exemplo, martelo, pregos e serrote para Ofício (carpinteiro), ou pergaminhos em branco, tinta e pena para Ofício (escriba). Um personagem sem os instrumentos de seu Ofício sofre –5 nessa perícia.",
  },
  "Luneta": {
    name: "Luneta", category: "gear", weight: 0.5, price: "100 TO",
    equipSlot: "none", spaces: 1,
    description: "Instrumento valioso que consiste de um cilindro metálico com duas lentes. Concede +5 em testes de Percepção para observar coisas em alcance longo ou além.",
  },
  "Maleta de Medicamentos": {
    name: "Maleta de Medicamentos", category: "gear", weight: 2, price: "50 TO",
    equipSlot: "none", spaces: 1,
    description: "Caixa de madeira com ervas, unguentos, bandagens e outros materiais úteis. Um personagem sem este item sofre –5 em testes de Cura.",
  },
  "Sela": {
    name: "Sela", category: "gear", weight: 5, price: "20 TO",
    equipSlot: "none", spaces: 1,
    description: "Peça de couro e pelego, com arreios, colocada sobre o lombo de uma montaria para o cavaleiro se sentar e conduzir o animal. Um personagem montado em uma montaria sem sela sofre –5 em testes de Cavalgar. Usada no animal, a sela não ocupa espaço de carga do personagem.",
  },
  "Tambor das Profundezas": {
    name: "Tambor das Profundezas", category: "gear", weight: 2, price: "80 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Instrumento típico dos anões de Doherimm, capaz de sons graves e retumbantes. Enquanto empunhado, dobra o alcance da habilidade Inspiração e de qualquer Música de Bardo. Conta como um instrumento musical.",
  },

  // 3. Vestuário
  "Andrajos": {
    name: "Andrajos", category: "gear", weight: 0.5, price: "1 TO",
    equipSlot: "body", spaces: 0,
    description: "Roupas típicas de um aldeão: camisa larga e calças soltas, ou blusa e saia; não incluem botas (os mais pobres andam descalços). Impõe –2 em perícias baseadas em Carisma contra pessoas que se importam com classe social.",
  },
  "Bandana": {
    name: "Bandana", category: "gear", weight: 0.1, price: "5 TO",
    equipSlot: "body", spaces: 1,
    description: "Lenço tipicamente usado por bandidos e piratas. Concede +1 em testes de Intimidação.",
  },
  "Botas Reforçadas": {
    name: "Botas Reforçadas", category: "gear", weight: 1, price: "20 TO",
    equipSlot: "body", spaces: 1,
    description: "Botas grossas e resistentes, de cano alto, que protegem contra perigos do terreno. Aumentam o deslocamento em +1,5m quando ele for reduzido por terreno difícil (aplicado após a redução).",
  },
  "Camisa Bufante": {
    name: "Camisa Bufante", category: "gear", weight: 0.5, price: "25 TO",
    equipSlot: "body", spaces: 1,
    description: "Blusa colorida, com mangas e golas longas e encrespadas. Concede +1 em testes de Atuação.",
  },
  "Capa Esvoaçante": {
    name: "Capa Esvoaçante", category: "gear", weight: 0.5, price: "25 TO",
    equipSlot: "body", spaces: 1,
    description: "Capa de seda favorita entre heróis ousados, que produz movimentos amplos e chamativos. Concede +1 em testes de Enganação.",
  },
  "Capa Pesada": {
    name: "Capa Pesada", category: "gear", weight: 2, price: "15 TO",
    equipSlot: "body", spaces: 1,
    description: "Capa de couro grossa e resistente. Protege e aquece o corpo, concedendo +1 em testes de Fortitude.",
  },
  "Casaco Longo": {
    name: "Casaco Longo", category: "gear", weight: 3, price: "20 TO",
    equipSlot: "body", armorPenalty: 2, spaces: 1,
    description: "Casaco feito de peles ou couro grosso, forrado com lã e impermeabilizado com óleo; é quente e pesado. Concede +5 em testes de Fortitude para resistir a efeitos de frio, mas impõe penalidade de armadura de –2.",
  },
  "Chapéu Arcano": {
    name: "Chapéu Arcano", category: "gear", weight: 0.5, price: "50 TO",
    equipSlot: "body", spaces: 1,
    description: "Chapéu pontudo com pinturas e bordados de símbolos místicos que ajudam a canalizar energias mágicas. Concede +1 ponto de mana, mas apenas para personagens que possuam a habilidade de classe Caminho do Arcanista.",
  },
  "Enfeite de Elmo": {
    name: "Enfeite de Elmo", category: "gear", weight: 0.3, price: "15 TO",
    equipSlot: "body", spaces: 1,
    description: "Adorno chamativo, como crina de cavalo, plumas, asas ou um totem de animal. Concede +2 de resistência a efeitos de medo.",
  },
  "Farrapos de Ermitão": {
    name: "Farrapos de Ermitão", category: "gear", weight: 1, price: "1 TO",
    equipSlot: "body", spaces: 1,
    description: "Trapos \"adornados\" com plantas e raízes, típicos de eremitas. Impõe –2 em testes de Diplomacia e em testes de Investigação para interrogar, mas concede +2 em testes de Adestramento.",
  },
  "Gorro de Ervas": {
    name: "Gorro de Ervas", category: "gear", weight: 0.3, price: "75 TO",
    equipSlot: "body", spaces: 1,
    description: "Chapéu formado por duas camadas de tecido, preenchido com ervas preparadas para auxiliar a concentração do usuário. Concede +1 em testes de Vontade.",
  },
  "Luva de Pelica": {
    name: "Luva de Pelica", category: "gear", weight: 0.1, price: "5 TO",
    equipSlot: "body", spaces: 1,
    description: "Luvas delicadas que preservam o tato e impedem que o suor deixe os dedos escorregadios. Concedem +1 em testes de Ladinagem.",
  },
  "Manopla": {
    name: "Manopla", category: "gear", weight: 1, price: "10 TO",
    equipSlot: "body", spaces: 1,
    description: "Luva metálica que torna letal o dano de ataques desarmados. Conta como uma arma para receber melhorias e encantos, aplicáveis aos seus ataques desarmados.",
  },
  "Manto Camuflado": {
    name: "Manto Camuflado", category: "gear", weight: 0.5, price: "12 TO",
    equipSlot: "body", spaces: 1,
    description: "Manto confeccionado para um tipo de terreno específico (veja a habilidade Explorador). Usado no terreno correto, concede +2 em testes de Furtividade.",
  },
  "Manto Eclesiástico": {
    name: "Manto Eclesiástico", category: "gear", weight: 0.5, price: "20 TO",
    equipSlot: "body", spaces: 1,
    description: "Manto típico de igrejas e templos. Concede +1 em testes de Religião.",
  },
  "Robe de Mago": {
    name: "Robe de Mago", category: "gear", weight: 0.5, price: "50 TO",
    equipSlot: "body", spaces: 1,
    description: "Manto longo, adornado com temas arcanos. Concede +1 em testes de Misticismo.",
  },
  "Sapatos de Camurça": {
    name: "Sapatos de Camurça", category: "gear", weight: 0.3, price: "8 TO",
    equipSlot: "body", spaces: 1,
    description: "Sapatos leves e resistentes que aprimoram o equilíbrio e a firmeza dos pés. Concedem +1 em testes de Acrobacia.",
  },
  "Tabardo": {
    name: "Tabardo", category: "gear", weight: 0.5, price: "10 TO",
    equipSlot: "body", spaces: 1,
    description: "Peça de tecido usada como um colete, cobrindo peito e costas, geralmente ostentando a heráldica de um reino, igreja, casa nobre ou ordem de cavaleiros. Concede +1 em testes de Diplomacia.",
  },
  "Veste da Corte": {
    name: "Veste da Corte", category: "gear", weight: 1, price: "100 TO",
    equipSlot: "body", spaces: 1,
    description: "Roupas de luxo, feitas sob medida e adequadas à nobreza e realeza, incluindo joias como anéis e colares. Em certos ambientes aristocráticos (um baile, um salão de palácio), um personagem que não esteja vestindo este item sofre –5 em perícias baseadas em Carisma.",
  },
  "Veste de Seda": {
    name: "Veste de Seda", category: "gear", weight: 0.5, price: "25 TO",
    equipSlot: "body", spaces: 1,
    description: "Roupa leve e elegante que deixa os movimentos os mais livres possíveis. Concede +1 em testes de Reflexos.",
  },

  // 4. Esotéricos
  "Bolsa de Pó": {
    name: "Bolsa de Pó", category: "gear", weight: 0.5, price: "300 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Bolsa com pó multicolorido, fabricado a partir de pétalas trituradas de flores que nascem apenas na Pondsmânia. Ao lançar uma magia de encantamento ou ilusão, você recebe +2 PM para gastar em aprimoramentos dessa magia.",
  },
  "Cajado Arcano": {
    name: "Cajado Arcano", category: "gear", weight: 2, price: "1000 TO",
    equipSlot: "mainHand", traits: ["foco", "duas-maos"], spaces: 2,
    description: "Cajado típico, feito de madeira de boa qualidade e entalhado com runas. Aumenta em +1 o limite de PM que você pode gastar em magias arcanas e em +1 a CD para resistir a elas. Precisa ser empunhado com as duas mãos para fornecer seus benefícios — este item ocupa a mão principal e a mão secundária simultaneamente. Pode ser usado como arma, com as estatísticas de um bordão.",
  },
  "Cetro Elemental": {
    name: "Cetro Elemental", category: "gear", weight: 0.5, price: "750 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Cetro de madeira ou metal com uma pedra preciosa na ponta que o afina a um tipo de dano: esmeralda (ácido), topázio (eletricidade), rubi (fogo) ou safira (frio). Ao lançar uma magia que cause dano do tipo do cetro, o dano dessa magia aumenta em um dado do mesmo tipo.",
  },
  "Costela de Lich": {
    name: "Costela de Lich", category: "gear", weight: 0.3, price: "300 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Varinha feita a partir do osso de um morto-vivo. Suas magias causam +1d6 pontos de dano de trevas adicional. Enquanto a empunha, você não recupera pontos de vida por efeitos mágicos de cura.",
  },
  "Dedo de Ente": {
    name: "Dedo de Ente", category: "gear", weight: 0.3, price: "200 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Varinha feita a partir da madeira de uma árvore senciente. Sempre que lança uma magia, role 1d4; com um resultado 4, você recupera 1 PM.",
  },
  "Luva de Ferro": {
    name: "Luva de Ferro", category: "gear", weight: 0.5, price: "150 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Conjunto de dedais interligados por correntes. Suas magias arcanas de alcance pessoal que concedem bônus na Defesa ou em testes de resistência têm esse bônus aumentado em +1.",
  },
  "Medalhão de Prata": {
    name: "Medalhão de Prata", category: "gear", weight: 0.3, price: "750 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Medalhão de prata gravado com a runa pessoal do conjurador. Diminui em –1 PM o custo de magias de alcance pessoal.",
  },
  "Orbe Cristalina": {
    name: "Orbe Cristalina", category: "gear", weight: 0.5, price: "750 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Esfera perfeita que concentra o poder mágico do conjurador. Aumenta em +1 o limite de PM que você pode gastar em magias arcanas.",
  },
  "Tomo Hermético": {
    name: "Tomo Hermético", category: "gear", weight: 1.5, price: "1500 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Livro de tratados que aprofundam a compreensão do conjurador sobre uma escola de magia específica, definida na compra ou fabricação do item. Aumenta em +2 a CD para resistir às suas magias arcanas dessa escola.",
  },
  "Varinha Arcana": {
    name: "Varinha Arcana", category: "gear", weight: 0.3, price: "100 TO",
    equipSlot: "offHand", traits: ["foco"], spaces: 1,
    description: "Varinha típica, feita de madeira de boa qualidade e entalhada com runas. Aumenta em +1 a CD para resistir às suas magias arcanas.",
  },

  // 5. Alquímicos — 5.1 Preparados
  "Ácido": {
    name: "Ácido", category: "gear", weight: 0.5, price: "10 TO", spaces: 0.5,
    equipSlot: "none", tags: ["preparado-alquimico"],
    description: "Frasco de vidro com ácido alquímico corrosivo. Ação padrão contra uma criatura em alcance curto: causa 2d4 pontos de dano de ácido (Reflexos CD Des reduz à metade). CD de fabricação 15.",
  },
  "Bálsamo Restaurador": {
    name: "Bálsamo Restaurador", category: "gear", weight: 0.5, price: "10 TO", spaces: 0.5,
    equipSlot: "none", tags: ["preparado-alquimico"],
    description: "Pasta verde de ervas medicinais. Aplicá-la num ferimento é uma ação completa e recupera 2d4 pontos de vida. CD de fabricação 15.",
  },
  "Bomba": {
    name: "Bomba", category: "gear", weight: 0.5, price: "50 TO", spaces: 0.5,
    equipSlot: "none", tags: ["preparado-alquimico"],
    description: "Granada rudimentar. Exige empunhar, gastar uma ação de movimento para acender o pavio e uma ação padrão para arremessá-la em um ponto em alcance curto. Criaturas a até 3m do ponto sofrem 6d6 pontos de dano de impacto (Reflexos CD Des reduz à metade). CD de fabricação 15.",
  },
  "Cosmético": {
    name: "Cosmético", category: "gear", weight: 0.5, price: "30 TO", spaces: 0.5,
    equipSlot: "none", tags: ["preparado-alquimico"],
    description: "Perfume ou maquiagem alquímica. Aplicar é uma ação completa; fornece +2 em testes de perícias baseadas em Carisma até o fim da cena. CD de fabricação 15.",
  },
  "Elixir do Amor": {
    name: "Elixir do Amor", category: "gear", weight: 0.5, price: "100 TO", spaces: 0.5,
    equipSlot: "none", tags: ["preparado-alquimico"],
    description: "Líquido adocicado. Um humanoide que o bebe fica apaixonado (condição enfeitiçado) pela primeira criatura que enxergar, por 1d3 dias (Vontade CD Car anula). CD de fabricação 15.",
  },
  "Essência de Mana": {
    name: "Essência de Mana", category: "gear", weight: 0.5, price: "50 TO", spaces: 0.5,
    equipSlot: "none", tags: ["preparado-alquimico"],
    description: "Poção de ervas raras e compostos alquímicos. Beber é uma ação padrão e recupera 1d4 pontos de mana. CD de fabricação 15.",
  },
  "Fogo Alquímico": {
    name: "Fogo Alquímico", category: "gear", weight: 0.5, price: "10 TO", spaces: 0.5,
    equipSlot: "none", tags: ["preparado-alquimico"],
    description: "Frasco de cerâmica com substância que entra em combustão em contato com o ar. Ação padrão contra uma criatura em alcance curto: causa 1d6 pontos de dano de fogo e a deixa em chamas. Reflexos (CD Des) reduz o dano à metade e evita as chamas. CD de fabricação 15.",
  },
  "Pó do Desaparecimento": {
    name: "Pó do Desaparecimento", category: "gear", weight: 0.5, price: "100 TO", spaces: 0.5,
    equipSlot: "none", tags: ["preparado-alquimico"],
    description: "Pó que torna a criatura ou objeto coberto invisível (como em Invisibilidade) por 2d6 rodadas. O usuário não sabe quando a invisibilidade vai terminar. CD de fabricação 15.",
  },

  // 5.2 Catalisadores
  "Baga-de-Fogo": {
    name: "Baga-de-Fogo", category: "gear", weight: 0.5, price: "15 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Pequeno fruto vermelho picante. Catalisador: precisa ser empunhado para usar (um por vez); adiciona +1d6 de dano de fogo a uma magia que já cause dano lançada nesta rodada. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Dente-de-Dragão": {
    name: "Dente-de-Dragão", category: "gear", weight: 0.5, price: "30 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Flor com formato de presa de monstro. Catalisador: aumenta o dano de uma magia que já cause dano em um dado do mesmo tipo. Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Essência Abissal": {
    name: "Essência Abissal", category: "gear", weight: 0.5, price: "150 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Líquido espesso produzido do sangue de criaturas demoníacas. Catalisador: aumenta o dano de fogo de uma magia em um passo (ex.: d4→d6→d8...). Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Líquen Lilás": {
    name: "Líquen Lilás", category: "gear", weight: 0.5, price: "15 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Planta cristalina das Uivantes. Catalisador: adiciona +1d6 de dano de frio a uma magia que já cause dano. Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Musgo Púrpura": {
    name: "Musgo Púrpura", category: "gear", weight: 0.5, price: "15 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Fungo cintilante de florestas fechadas. Catalisador: fornece +2 na CD de resistência de magias de ilusão lançadas com ele. Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Ossos de Monstro": {
    name: "Ossos de Monstro", category: "gear", weight: 0.5, price: "15 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Falanges de criaturas monstruosas tratadas com óleos alquímicos. Catalisador: fornece +2 na CD de resistência de magias de necromancia lançadas com ele. Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Pó de Cristal": {
    name: "Pó de Cristal", category: "gear", weight: 0.5, price: "30 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Pitada de mineral cristalino puro (quartzo ou topázio). Catalisador: diminui o custo de uma magia de encantamento em –1 PM (reduções de custo acumulam). Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Pó de Giz": {
    name: "Pó de Giz", category: "gear", weight: 0.5, price: "30 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Calcário esmagado em pó. Catalisador: diminui o custo de uma magia de convocação em –1 PM (reduções de custo acumulam). Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Saco de Sal": {
    name: "Saco de Sal", category: "gear", weight: 0.5, price: "15 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Saco de couro com sal marinho. Catalisador: fornece +2 na CD de resistência de magias de abjuração lançadas com ele. Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Seixo de Âmbar": {
    name: "Seixo de Âmbar", category: "gear", weight: 0.5, price: "30 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Gema de seiva de árvore fossilizada. Catalisador: diminui o custo de uma magia de transmutação em –1 PM (reduções de custo acumulam). Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },
  "Terra de Cemitério": {
    name: "Terra de Cemitério", category: "gear", weight: 0.5, price: "15 TO", spaces: 0.5,
    equipSlot: "none", tags: ["catalisador"],
    description: "Punhado de terra colhida à noite de um cemitério. Catalisador: adiciona +1d6 de dano de trevas a uma magia que já cause dano. Empunhar para usar, um catalisador por vez. CD de fabricação 15 (treinado em Misticismo).",
  },

  // 5.3 Venenos
  "Beladona": {
    name: "Beladona", category: "gear", weight: 0.5, price: "1500 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "ingestao"],
    description: "Planta extremamente tóxica que afeta o sistema nervoso. Ingestão. Se a vítima falhar em Fortitude (CD do aplicador, chave Int), fica paralisada (lenta) por 3 rodadas. A CD para fabricar e para resistir a este veneno aumenta em +5 (CD base de fabricação 20+5).",
  },
  "Bruma Sonolenta": {
    name: "Bruma Sonolenta", category: "gear", weight: 0.5, price: "150 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "inalacao"],
    description: "Gás sonífero armazenado em frasco, arremessável a alcance curto; ao quebrar libera o veneno num cubo de 3m de lado. Se a vítima falhar em Fortitude (CD do aplicador, chave Int), fica inconsciente (enjoada por 1 rodada). CD de fabricação 20.",
  },
  "Cicuta": {
    name: "Cicuta", category: "gear", weight: 0.5, price: "60 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "ingestao"],
    description: "Planta cuja ingestão causa náusea, dores e morte. Ingestão. Se a vítima falhar em Fortitude (CD do aplicador, chave Int), perde 1d12 PV por rodada durante 3 rodadas (se passar no teste, perde 1d12 PV uma única vez). Deixa a vítima envenenada até curada. CD de fabricação 20.",
  },
  "Essência de Sombra": {
    name: "Essência de Sombra", category: "gear", weight: 0.5, price: "100 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "contato"],
    description: "Composto alquímico que canaliza energia de trevas. Contato (aplicado em arma; 1 em 1d6 ao aplicar envenena o aplicador). Se a vítima falhar em Fortitude (CD do aplicador, chave Int), fica debilitada (fraca) até curar a condição envenenada. CD de fabricação 20.",
  },
  "Névoa Tóxica": {
    name: "Névoa Tóxica", category: "gear", weight: 0.5, price: "30 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "inalacao"],
    description: "Gás verde que queima e corrói pele e pulmões, arremessável a alcance curto; ao quebrar libera o veneno num cubo de 3m de lado. Se a vítima falhar em Fortitude (CD do aplicador, chave Int), perde 1d12 PV por rodada durante 3 rodadas (se passar, perde 1d12 PV uma vez). CD de fabricação 20.",
  },
  "Peçonha Comum": {
    name: "Peçonha Comum", category: "gear", weight: 0.5, price: "15 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "contato"],
    description: "Veneno típico extraído de animais ou plantas tóxicas. Contato (aplicado em arma; 1 em 1d6 ao aplicar envenena o aplicador). Se a vítima falhar em Fortitude (CD do aplicador, chave Int), perde 1d12 PV. CD de fabricação 20.",
  },
  "Peçonha Concentrada": {
    name: "Peçonha Concentrada", category: "gear", weight: 0.5, price: "90 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "contato"],
    description: "Dose concentrada da peçonha comum. Contato (aplicado em arma; 1 em 1d6 ao aplicar envenena o aplicador). Se a vítima falhar em Fortitude (CD do aplicador, chave Int), perde 1d12 PV por rodada durante 3 rodadas (se passar, perde 1d12 PV uma vez). CD de fabricação 20.",
  },
  "Peçonha Potente": {
    name: "Peçonha Potente", category: "gear", weight: 0.5, price: "600 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "contato"],
    description: "Veneno poderoso extraído de animais ou plantas perigosos. Contato (aplicado em arma; 1 em 1d6 ao aplicar envenena o aplicador). Se a vítima falhar em Fortitude (CD do aplicador, chave Int), perde 2d12 PV por rodada durante 3 rodadas (se passar, perde 2d12 PV uma vez). CD de fabricação 20.",
  },
  "Pó de Lich": {
    name: "Pó de Lich", category: "gear", weight: 0.5, price: "3000 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "ingestao"],
    description: "Veneno letal usado para assassinar alvos poderosos. Ingestão. Se a vítima falhar em Fortitude (CD do aplicador, chave Int), perde 4d12 PV por rodada durante 5 rodadas (se passar, perde 4d12 PV uma vez). A CD para fabricar e para resistir a este veneno aumenta em +5 (CD base de fabricação 20+5).",
  },
  "Riso de Nimb": {
    name: "Riso de Nimb", category: "gear", weight: 0.5, price: "150 TO", spaces: 0.5,
    equipSlot: "none", tags: ["veneno", "inalacao"],
    description: "Gás púrpura que faz a vítima rir descontroladamente e agir de forma caótica, arremessável a alcance curto; ao quebrar libera o veneno num cubo de 3m de lado. Se a vítima falhar em Fortitude (CD do aplicador, chave Int), fica confusa (confusa por 1 rodada). CD de fabricação 20.",
  },

  // 6. Alimentação
  "Batata Valkariana": {
    name: "Batata Valkariana", category: "gear", weight: 0.5, price: "2 TO", spaces: 0.5,
    equipSlot: "none",
    description: "Batatas fritas em óleo, típicas de Valkaria. Consumida ao ser comprada/fabricada; fornece +1d6 num único teste à escolha do personagem, realizado nesse dia. Bônus de alimentação dura um dia; um bônus por dia.",
  },
  "Bebida Comum": {
    name: "Bebida Comum", category: "gear", weight: 0.5, price: "0.1 TO", spaces: 0.5,
    equipSlot: "none",
    description: "Caneca da bebida mais comum do local, geralmente cerveja. Sem efeito mecânico — refeição/bebida corriqueira, apenas pano de fundo.",
  },
  "Gorad Quente": {
    name: "Gorad Quente", category: "gear", weight: 0.5, price: "18 TO", spaces: 0.5,
    equipSlot: "none",
    description: "Gorad e leite servidos quentes. Consumido ao ser comprado/fabricado; fornece +2 pontos de mana temporários. Bônus de alimentação dura um dia; um bônus por dia.",
  },
  "Macarrão de Yuvalin": {
    name: "Macarrão de Yuvalin", category: "gear", weight: 0.5, price: "6 TO", spaces: 0.5,
    equipSlot: "none",
    description: "Prato reforçado de macarrão, bacon e creme de leite, originário de Yuvalin (Zakharov). Consumido ao ser comprado/fabricado; fornece +5 pontos de vida temporários. Bônus de alimentação dura um dia; um bônus por dia.",
  },
  "Prato do Aventureiro": {
    name: "Prato do Aventureiro", category: "gear", weight: 0.5, price: "1 TO", spaces: 0.5,
    equipSlot: "none",
    description: "Cozido simples de galinha com legumes. Consumido ao ser comprado/fabricado; na próxima noite de sono aumenta a recuperação de pontos de vida em +1 por nível. Bônus de alimentação dura um dia; um bônus por dia.",
  },
  "Ração de Viagem": {
    name: "Ração de Viagem", category: "gear", weight: 0.5, price: "0.5 TO", spaces: 0.5,
    equipSlot: "none",
    description: "Porção de alimentos conservados (carne defumada, frutas secas, pão, queijo, biscoitos) que alimenta uma pessoa por um dia. Mantida seca dura bastante; se molhada, estraga em 24 horas. Sem efeito mecânico de bônus.",
  },
  "Refeição Comum": {
    name: "Refeição Comum", category: "gear", weight: 0.5, price: "0.3 TO", spaces: 0.5,
    equipSlot: "none",
    description: "Refeição típica com pão, queijo, cozido de carne ou galinha com legumes e uma caneca de bebida. Sem efeito mecânico — refeição corriqueira, apenas pano de fundo.",
  },
  "Sopa de Peixe": {
    name: "Sopa de Peixe", category: "gear", weight: 0.5, price: "1 TO", spaces: 0.5,
    equipSlot: "none",
    description: "Cozido humilde de peixe com verduras. Consumido ao ser comprado/fabricado; na próxima noite de sono aumenta a recuperação de pontos de mana em +1 por nível. Bônus de alimentação dura um dia; um bônus por dia.",
  },

  // 7. Animais — os parceiros/montarias do livro (Cão de Caça, Cavalo, Cavalo
  // de Guerra, Pônei, Pônei de Guerra, Trobo) vivem em companions.ts, que já é
  // o dono desse domínio (grants de movimento/perícia por montaria). Aqui só
  // ficam os acessórios de montaria, que não são parceiros.
  "Alforjes": {
    name: "Alforjes", category: "gear", weight: 1, price: "30 TO", spaces: 0,
    equipSlot: "none", cargoCapacity: 10,
    description: "Sacos de couro presos a uma sela. Permitem que um parceiro montaria carregue até 10 espaços de item para o personagem.",
  },
  "Estábulo": {
    name: "Estábulo", category: "gear", weight: 0, price: "0.1 TO", spaces: 0,
    equipSlot: "none",
    description: "Serviço de hospedagem para animal, cobrado por dia. Inclui alimentação do animal.",
  },

  // 8. Veículos
  "Balão Goblin": {
    name: "Balão Goblin", category: "vehicle", weight: 0, price: "200 TO", spaces: 0,
    equipSlot: "vehicle", cargoCapacity: 160,
    description: "Engenho tecnológico goblin feito de bolsas de couro e tecidos remendados, com gôndola em forma de cesto. Tamanho Enorme, deslocamento voo 12m, Defesa 5 (+ Des do baloeiro), 100 PV; carrega até 8 criaturas Médias ou 160 espaços. Ao perder mais da metade dos PV começa a cair lentamente e cada ocupante sofre 4d6 de dano de impacto (Ref CD 15 reduz à metade); se perder todos os PV cai de forma perigosa (dano normal de queda). Remendar em voo: ação completa e Ofício (artesanato) CD 15 recupera 1d8 PV do balão.",
  },
  "Carruagem": {
    name: "Carruagem", category: "vehicle", weight: 0, price: "200 TO", spaces: 0,
    equipSlot: "vehicle",
    description: "Veículo fechado de quatro rodas, puxado por dois cavalos ou um trobo (arreios inclusos); transporta até quatro passageiros em cabine fechada mais dois condutores do lado de fora. Mesmas estatísticas da carroça (Tamanho Grande, deslocamento 9m, Defesa 8 + Des do condutor, 50 PV), mas fornece cobertura leve aos passageiros.",
  },
  "Canoa": {
    name: "Canoa", category: "vehicle", weight: 0, price: "50 TO", spaces: 0,
    equipSlot: "vehicle",
    description: "A mais simples das embarcações, construída a partir de um único tronco de árvore. Capacidade para 1–2 pessoas.",
  },
  "Veleiro": {
    name: "Veleiro", category: "vehicle", weight: 0, price: "10000 TO", spaces: 0,
    equipSlot: "vehicle",
    description: "Navio de viagem com três mastros, popular entre mercadores. Capacidade para grande carga.",
  },

  // 9. Serviços — não são itens físicos; catalogados para uso em telas de
  // compra/gasto de T$, sem `weight`/`spaces` mecânicos reais.
  "Hospedagem Comum": {
    name: "Hospedagem Comum", category: "gear", weight: 0, price: "0.5 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço por noite; espaço no salão comunal de uma estalagem/taverna (pulgas e ratos), inclui refeição de pão, sopa e água. Recupera 1 PV e 1 PM por nível na noite de descanso.",
  },
  "Hospedagem Confortável": {
    name: "Hospedagem Confortável", category: "gear", weight: 0, price: "4 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço por noite; quarto pequeno privativo com cama de colchão de palha e baú, inclui refeição de pão, queijo, cozido de galinha com legumes e cerveja ou vinho aguado. Recupera 2 PV e 2 PM por nível na noite de descanso.",
  },
  "Hospedagem Luxuosa": {
    name: "Hospedagem Luxuosa", category: "gear", weight: 0, price: "20 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço por noite; quarto grande com colchão de algodão/penas, cortinas, banho de água quente, inclui refeição de carne, frutas, doces e vinho de boa safra (disponível normalmente só em cidades/metrópoles). Recupera 3 PV e 3 PM por nível na noite de descanso.",
  },
  "Condução Terrestre": {
    name: "Condução Terrestre", category: "gear", weight: 0, price: "1 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço de T$ 1 por km, viagem em carroça.",
  },
  "Condução Marítima": {
    name: "Condução Marítima", category: "gear", weight: 0, price: "0.1 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço de T$ 0,1 por km, viagem em navio.",
  },
  "Condução Aérea": {
    name: "Condução Aérea", category: "gear", weight: 0, price: "10 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço de T$ 10 por km, viagem em balão goblin. Viajar assim é arriscado: a cada 100 km há 1 chance em 20 de queda (não fatal).",
  },
  "Curandeiro": {
    name: "Curandeiro", category: "gear", weight: 0, price: "5 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço para receber cuidados prolongados ou tratamento contra doença ou veneno na casa do curandeiro (curandeiros não acompanham aventureiros em jornadas).",
  },
  "Mensageiro": {
    name: "Mensageiro", category: "gear", weight: 0, price: "1 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço de T$ 1 por km; entrega de mensagens a pé, a cavalo ou por navio.",
  },
  "Magia de 1º Círculo (Serviço)": {
    name: "Magia de 1º Círculo (Serviço)", category: "gear", weight: 0, price: "10 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço para um conjurador lançar em você uma magia de 1º círculo em situação comum e segura (o conjurador não acompanha o comprador em aventuras).",
  },
  "Magia de 2º Círculo (Serviço)": {
    name: "Magia de 2º Círculo (Serviço)", category: "gear", weight: 0, price: "90 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço para um conjurador lançar em você uma magia de 2º círculo em situação comum e segura (o conjurador não acompanha o comprador em aventuras).",
  },
  "Magia de 3º Círculo (Serviço)": {
    name: "Magia de 3º Círculo (Serviço)", category: "gear", weight: 0, price: "360 TO", spaces: 0,
    equipSlot: "none",
    description: "SERVIÇO, não item físico. Preço para um conjurador lançar em você uma magia de 3º círculo em situação comum e segura (o conjurador não acompanha o comprador em aventuras).",
  },
};

import { COMPANIONS } from "./companions";
export const CREATION_ITEMS: Record<string, CreationItemDef> = { ...BASE_ITEMS, ...COMPANIONS };

// ─── Nome livre → item do catálogo ────────────────────────
// As origens (e outras fontes em prosa) nomeiam itens com rótulos que não são
// a chave do catálogo. O alias cobre os casos 1:1 conhecidos.
export const ITEM_NAME_ALIASES: Record<string, string> = {
  "Kit de Ladrão":       "Ferramentas de Ladrão",
  "Kit de Medicamentos": "Maleta de Medicamentos",
  "Kit de Ofício":       "Instrumentos de Ofício",
  "Traje da Corte":      "Veste da Corte",
  "Traje de Artista":    "Roupa de Artista",
  "Traje de Plebeu":     "Roupa Comum",
  "Trajes Escuros":      "Roupas Escuras",
  "20 Flechas":          "Flechas (20)",
  // Origens que escrevem o item numa frase, não como nome próprio.
  "Um uniforme militar":          "Uniforme Militar",
  "Uma insígnia de seu exército": "Insígnia Militar",
};

// Resolve um nome (chave do catálogo OU alias) numa instância de inventário.
// ponytail: nome sem def no catálogo vira item avulso de peso 0 em vez de ser
// descartado em silêncio — o jogador enxerga o que a origem concedeu, só sem
// stats. Preencher o catálogo (e apagar o fallback) é a saída definitiva; os
// nomes pendentes estão em docs/content-gaps.md.
export function toCreationItem(name: string, instanceId: string): CreationItem {
  // "Uma Carroça" / "Um Trobo": a origem escreve com artigo, o catálogo não.
  const bare = name.replace(/^(Uma?|Uns|Umas)\s+/, "");
  const def = [name, ITEM_NAME_ALIASES[name], bare, ITEM_NAME_ALIASES[bare]]
    .map((k) => (k ? CREATION_ITEMS[k] : undefined))
    .find(Boolean);
  if (def) return { ...def, instanceId, granted: true };
  return {
    name,
    category: "gear",
    weight: 0,
    price: "—",
    equipSlot: "none",
    description: "Item concedido pela sua história — sem ficha mecânica no catálogo.",
    completeness: "partial",
    instanceId,
    granted: true,
  };
}

// ─── Reskin: nome/descrição de exibição ───────────────────
// Fallback do reskin, num lugar só: custom se houver, senão o catálogo.
// TODA a UI que mostra item para o jogador passa por aqui — o nome cru
// (`item.name`) fica reservado pra quem usa nome como CHAVE (lookup no
// catálogo em resolveRef, id de rolagem em rollId, comparação de
// proficiência). Vazio/só espaço cai pro original: evita que um campo
// salvo em branco apague o nome do item na ficha.
type Reskinnable = { name: string; description?: string; customName?: string; customDescription?: string };

export function itemDisplayName(item: Reskinnable): string {
  return item.customName?.trim() || item.name;
}

export function itemDisplayDescription(item: Reskinnable): string {
  return item.customDescription?.trim() || item.description || "";
}

// true = a instância tem algum campo customizado em vigor (a UI marca esses
// itens com um selo discreto, e o "Restaurar original" só faz sentido neles).
export function isReskinned(item: Reskinnable): boolean {
  return Boolean(item.customName?.trim() || item.customDescription?.trim());
}

export const CATEGORY_LABEL: Record<ItemCategory, string> = {
  weapon:    "Arma",
  armor:     "Armadura",
  shield:    "Escudo",
  gear:      "Equipamento",
  companion: "Companheiro",
  mount:     "Montaria",
  vehicle:   "Veículo",
};

// ─── Perfil de crítico ────────────────────────────────────
// Compacto "margem/×mult" (padrão T20 = 20/×2). Ex.: "19/×3".
export function formatCritProfile(item: {
  critMargin?: number;
  critMultiplier?: number;
}): string {
  const margin = item.critMargin ?? 20;
  const mult = item.critMultiplier ?? 2;
  return `${margin}/×${mult}`;
}

// ─── Metadados de raridade (color-coding discreto) ────────
// Classes Tailwind literais (scanner JIT) — ponto de cor + rótulo, sem pintar o
// card inteiro. Escala dentro da paleta; lendário usa âmbar literal (como as
// cores de escola das magias).
export const TIER_META: Record<
  ItemTier,
  { label: string; dot: string; text: string; ring: string }
> = {
  "comum":    { label: "Comum",    dot: "bg-inkSoft/50", text: "text-inkSoft",   ring: "border-line" },
  "incomum":  { label: "Incomum",  dot: "bg-ok",         text: "text-ok",        ring: "border-ok/50" },
  "raro":     { label: "Raro",     dot: "bg-pm",         text: "text-pmInk",     ring: "border-pm/50" },
  "lendário": { label: "Lendário", dot: "bg-amber-400",  text: "text-amber-500", ring: "border-amber-400/60" },
  "mítico":   { label: "Mítico",   dot: "bg-brand",      text: "text-brand",     ring: "border-brand/60" },
};
