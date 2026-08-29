// ============================================================
// CHECK — poder ativo que custa PM precisa declarar `pmCost`
// ============================================================
//
// O botão de ligar uma habilidade no dock mostra o custo ao lado do nome
// ("En Garde · 1 PM"). Ele lê `pmCost`, e `Power` não tinha o campo — só
// `AbilityDef` tinha. Resultado: TODO poder ativo aparecia sem preço, e o
// jogador precisava abrir a descrição para saber quanto debitar do próprio
// pool. O motor não gasta PM (quem controla é o jogador), então mostrar o
// número é a única coisa que o app pode fazer aqui — e não estava fazendo.
//
// Este check impede a lacuna de voltar: se a descrição de um poder ativo diz
// "gaste N PM", o dado tem de declarar `pmCost`, e o valor tem de bater com o
// PRIMEIRO custo citado (os seguintes costumam ser aprimoramento: "e +1 PM
// para aumentar o bônus").
//
// Rodar: npx tsx scripts/check-power-pm-cost.ts

import { ALL_POWERS } from "../src/lib/data/powers";

const CUSTO_NO_TEXTO = /(\d+)\s*PM/;

// Poderes cujo texto cita PM mas cujo custo NÃO é de ligar o efeito — o número
// é de outra coisa (custo de terceiros, aprimoramento, recurso gasto pelo
// alvo). Cada entrada precisa do motivo.
const SEM_CUSTO_PROPRIO = new Map<string, string>([
  // (vazio hoje — entrada aqui exige justificativa)
]);

let falhou = false;

for (const p of ALL_POWERS) {
  if (p.activation !== "active") {
    // Poder passivo com pmCost é contradição: passivo vale sempre, de graça.
    if (p.pmCost !== undefined) {
      console.error(`[pm-cost] ${p.id}: declara pmCost mas não é activation:"active"`);
      falhou = true;
    }
    continue;
  }
  const m = (p.description ?? "").match(CUSTO_NO_TEXTO);
  const motivo = SEM_CUSTO_PROPRIO.get(p.id);

  if (!m) {
    if (p.pmCost !== undefined) {
      console.error(`[pm-cost] ${p.id}: declara pmCost ${p.pmCost}, mas a descrição não cita PM`);
      falhou = true;
    }
    continue;
  }
  if (motivo) continue;

  const noTexto = Number(m[1]);
  if (p.pmCost === undefined) {
    console.error(`[pm-cost] ${p.id}: descrição diz "${m[0]}" e o dado não declara pmCost`);
    falhou = true;
  } else if (p.pmCost !== noTexto) {
    console.error(`[pm-cost] ${p.id}: pmCost ${p.pmCost} não bate com "${m[0]}" da descrição`);
    falhou = true;
  }
}

// Allowlist podre (poder renomeado, lacuna já fechada) também falha: a lista
// tem de encolher sozinha, como a de check-power-grants.
for (const id of SEM_CUSTO_PROPRIO.keys()) {
  if (!ALL_POWERS.some((p) => p.id === id)) {
    console.error(`[pm-cost] allowlist cita "${id}", que não existe mais`);
    falhou = true;
  }
}

const ativos = ALL_POWERS.filter((p) => p.activation === "active");
const comCusto = ativos.filter((p) => p.pmCost !== undefined);
if (falhou) process.exit(1);
console.log(
  `[pm-cost] OK — ${ativos.length} poderes ativos, ${comCusto.length} com custo declarado.`
);
