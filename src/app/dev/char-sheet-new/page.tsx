"use client";

// ============================================================
// Preview da Ficha (apenas DEV) — sem banco, sem wizard.
// ============================================================
// Materializa um personagem completo (Clériga humana de Khalmyr, nível 8)
// direto na store e renderiza a CharacterSheetView de produção, para
// iterar no visual da ficha sem passar pela criação inteira.
//
// Rota: /dev/char-sheet-new — pode ser apagada quando não precisar mais.

import { useEffect, useState } from "react";
import { useCharacterStore } from "../../../store/character-store";
import { buildCharacter, type RaceOption, type ClassOption } from "../../../lib/character/buildCharacter";
import { CharacterSheetView } from "../../../components/character-sheet/CharacterSheetView";
import { CREATION_ITEMS, type CreationItem } from "../../../lib/constants/items";

const DEMO_RACE: RaceOption = {
  id: "humano",
  name: "Humano",
  description: "Versáteis e ambiciosos, os humanos se adaptam a qualquer papel.",
  strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0,
  flexibleAttrCount: 3,
  restrictedAttrs: [],
  supplementSource: "Livro Básico",
};

const DEMO_CLASS: ClassOption = {
  id: "clerigo",
  name: "Clérigo",
  description: "Sacerdote que canaliza o poder de uma divindade.",
  hitDie: "d8",
  primaryAttribute: "wis",
  initialHp: 16,
  hpPerLevel: 4,
  initialMana: 0,
  manaPerLevel: 3,
  fixedSkills: ["Religião"],
  classSkills: ["Diplomacia", "Fortitude", "Intuição", "Luta", "Misticismo", "Nobreza", "Vontade"],
  flexibleSkillChoices: 2,
  initialEquipment: [],
  supplementSource: "Livro Básico",
};

// `granted: true` de propósito: numa ficha REAL todo item que veio do kit
// inicial, da origem ou da devoção chega assim (toCreationItem o carimba), e
// uma fixture sem esse campo esconde bug — foi o que aconteceu com o botão de
// remover item da mochila, que parecia certo aqui e sumia na ficha de verdade.
function equip(name: string, instanceId: string): CreationItem {
  return { ...CREATION_ITEMS[name], instanceId, granted: true };
}

export default function CharSheetPreviewPage() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const character = buildCharacter("Aurelin Vantras", DEMO_RACE, DEMO_CLASS);
    character.level = 8;
    character.classes[0].classLevel = 8;
    character.baseStr = 12;
    character.baseDex = 12;
    character.baseCon = 14;
    character.baseInt = 10;
    character.baseWis = 17;
    character.baseCha = 13;
    character.currentHp = 46;

    const maca = equip("Maça", "maca-1");
    const brunea = equip("Brunea", "brunea-1");
    const escudo = equip("Escudo Leve", "escudo-1");
    const simbolo = equip("Símbolo Sagrado", "simbolo-1");
    const mochila = equip("Mochila", "mochila-1");
    const viajante = equip("Traje de Viajante", "viajante-1");

    useCharacterStore.setState({
      character,
      isDirty: false,
      flexibleRacialBonuses: ["wis", "con", "cha"],
      classTrainedSkills: ["Diplomacia", "Intuição"],
      intTrainedSkills: [],
      creationInventory: [maca, brunea, escudo, simbolo, mochila, viajante],
      // Escudo ocupa a mão secundária (não há mais slot de escudo próprio).
      // Símbolo Sagrado fica na mochila só — a posse já basta para os poderes
      // concedidos (não depende de estar equipado num slot).
      equippedItems: { mainHand: maca, body: brunea, offHand: escudo },
      knownSpells: ["resistencia-energia", "aviso", "compreensao"],
      devotion: { godId: "khalmyr", chosenPowers: ["coragem-total"] },
      currentPm: null,
    });

    // Playground: monta a store com dados fixos e só então libera o render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
    return () => useCharacterStore.getState().clearCharacter();
  }, []);

  if (!ready) return <div className="min-h-screen bg-canvas" />;
  // ?readonly=1 → mesma ficha no modo em que o MESTRE a vê na mesa (sem
  // rolagens, sem equipar, sem dano/cura). Sem isso, só dava pra checar o
  // modo consulta com duas contas e uma mesa montada.
  const readOnly =
    typeof window !== "undefined" && new URLSearchParams(window.location.search).has("readonly");
  return <CharacterSheetView readOnly={readOnly} />;
}
