// ============================================================
// COMBINADORES — a estratégia de fusão como DADO
// ============================================================
//
// `ResolvedGrants` tem ~40 campos heterogêneos, e cada um tem uma regra de
// combinação própria: atributo soma, perícia treinada é união, deslocamento
// base vale o maior, bônus tipado não acumula. Enquanto essas regras vivem
// escritas à mão dentro de um `mergeResolved` gigante, adicionar um campo exige
// lembrar de fundi-lo — e esquecer NÃO quebra o build. O resultado é um bônus
// que funciona ao resolver a raça isolada e some ao fundir raça + classe.
//
// Aqui a regra vira um valor: um `Combiner<T>` é um monoide sobre T. Declarada
// uma vez por campo (ver SHAPE em grants.ts), `emptyResolved` e `mergeResolved`
// deixam de ser escritos e passam a ser DERIVADOS — e o campo novo que faltar
// no SHAPE vira erro de compilação, não bug silencioso.
//
// Este arquivo não sabe nada de T20: só de números, conjuntos, listas e mapas.

export interface Combiner<T> {
  /** Elemento neutro: `merge(empty(), x) === x`. */
  empty(): T;
  /** Operação associativa: `merge(merge(a,b),c) === merge(a,merge(b,c))`. */
  merge(a: T, b: T): T;
  /**
   * Cópia defensiva de um valor que veio de UMA fonte só (chave presente em um
   * lado do mapa e ausente no outro). Sem ela, `merge` devolveria o próprio
   * container da fonte, e uma escrita posterior no resultado corromperia a
   * parte memoizada lá atrás — exatamente o cenário da memoização por fonte
   * (raça e classe estáveis, toggles voláteis).
   *
   * Ausente = valor imutável (número, booleano, string), onde a identidade já
   * é uma cópia perfeita.
   */
  clone?(v: T): T;
  /**
   * `merge` que ESCREVE no acumulador em vez de alocar um resultado novo.
   *
   * Existe por medida, não por gosto: um `ResolvedGrants` real é quase todo
   * vazio (um personagem não tem arma natural, nem redução de custo de PM, nem
   * troca de atributo), e o `merge` puro alocava uma lista nova para cada um
   * dos ~40 campos de cada fonte — 3,6× o custo do merge escrito à mão, que
   * fazia `push(...[])` e ia embora. Com esta variante o campo vazio custa um
   * laço de zero iterações, como antes.
   *
   * Só `combineAll` chama, e só sobre o acumulador que ele mesmo criou com
   * `zeroOf` — nenhuma fonte é dona dele. `v` nunca é mutado: o que for
   * guardado dele passa por `clone`. Ausente = cai no `merge`.
   */
  mergeInto?(acc: T, v: T): T;
}

/** `clone` quando o combinador define um; identidade quando o valor é imutável. */
const copiar = <T>(c: Combiner<T>, v: T): T => (c.clone ? c.clone(v) : v);

/** `mergeInto` quando o combinador define um; senão o `merge` alocante. */
const fundirEm = <T>(c: Combiner<T>, acc: T, v: T): T =>
  c.mergeInto ? c.mergeInto(acc, v) : c.merge(acc, v);

/** Chave própria — `in` acusaria `toString` e companhia vindas do protótipo. */
const temChave = (o: object, k: string): boolean =>
  Object.prototype.hasOwnProperty.call(o, k);

// ─── Escalares ──────────────────────────────────────────────────

/** Soma livre: o padrão de bônus sem tipo (PV, PM, Defesa untyped, carga). */
export const sum: Combiner<number> = { empty: () => 0, merge: (a, b) => a + b };

/** Disjunção: uma fonte que liga a flag basta (ex.: hasDivineSpellcasting). */
export const or: Combiner<boolean> = { empty: () => false, merge: (a, b) => a || b };

/**
 * Vale o maior — regra do deslocamento BASE e do stacking por bonusType.
 *
 * O neutro de um máximo seria `-Infinity`, mas aqui o domínio é fechado embaixo
 * (deslocamento em metros, ≥ 0) e o motor sempre partiu de 0: um modo que só
 * recebeu bônus tem base 0, não `-Infinity`. Manter 0 preserva esse
 * comportamento exatamente. Dentro de `byKey` o neutro nem chega a ser usado —
 * a chave presente num lado só é COPIADA, então um bônus tipado negativo
 * continua valendo o que vale.
 */
export const max: Combiner<number> = { empty: () => 0, merge: (a, b) => Math.max(a, b) };

/**
 * A última fonte vence (ex.: override de atributo-chave por magia, que hoje é
 * um `Object.assign` em cadeia). Não tem elemento neutro — "o último de nada"
 * não existe —, então só vale DENTRO de `byKey`, onde a chave ausente é
 * copiada em vez de fundida com o neutro. Usar no topo do SHAPE é erro, e o
 * `empty` avisa em vez de devolver `undefined` disfarçado de valor.
 */
export const last = <T>(): Combiner<T> => ({
  empty(): T {
    throw new Error("`last` não tem elemento neutro — use apenas dentro de byKey()");
  },
  merge: (_a, b) => b,
});

// ─── Coleções ───────────────────────────────────────────────────

/** Concatenação preservando ordem (listas de efeitos, pendências, escalas). */
export const concat = <T>(): Combiner<T[]> => ({
  empty: () => [],
  merge: (a, b) => [...a, ...b],
  clone: (v) => [...v],
  // Laço em vez de `push(...v)`: espalhar uma lista grande em argumentos
  // estoura a pilha, e aqui `v` vem de dado do jogo.
  mergeInto: (acc, v) => {
    for (const x of v) acc.push(x);
    return acc;
  },
});

/** União de conjuntos (perícias treinadas, proficiências, habilidades). */
export const unionSet = <T>(): Combiner<Set<T>> => ({
  empty: () => new Set<T>(),
  merge: (a, b) => new Set([...a, ...b]),
  clone: (v) => new Set(v),
  mergeInto: (acc, v) => {
    for (const x of v) acc.add(x);
    return acc;
  },
});

/**
 * Campo que NÃO se funde: é uma projeção de outro campo, recalculada depois do
 * merge. O `merge` devolve o acumulador intocado, e quem projeta sobrescreve.
 *
 * Existe para que o SHAPE diga a verdade. A alternativa era dar a esses campos
 * o combinador "natural" (soma, max) e confiar que ele concorda com a projeção
 * — o que é verdade hoje e é exatamente o tipo de acordo tácito que esta
 * refatoração inteira existe para eliminar. `derived` deixa escrito, na linha
 * do campo, que ali não se funde nada.
 */
export const derived = <T>(empty: () => T): Combiner<T> => ({
  empty,
  merge: (acc) => acc,
  mergeInto: (acc) => acc,
});

// ─── Compostos ──────────────────────────────────────────────────

/** Estratégia por campo de um registro de forma fixa. */
export type Shape<T> = { [K in keyof T]-?: Combiner<T[K]> };

/**
 * Combina registro a registro, cada campo pela sua própria estratégia.
 * É o que faz `{ value: max, bonus: sum, ignoreLoadPenalty: or }` — a regra
 * do deslocamento — existir num lugar só, em vez de repetida no resolvedor e
 * no merge.
 */
export function struct<T extends object>(shape: Shape<T>): Combiner<T> {
  const campos = Object.keys(shape) as (keyof T)[];
  return {
    empty: () => {
      const o = {} as T;
      for (const k of campos) o[k] = shape[k].empty();
      return o;
    },
    merge: (a, b) => {
      const o = {} as T;
      for (const k of campos) o[k] = shape[k].merge(a[k], b[k]);
      return o;
    },
    clone: (v) => {
      const o = {} as T;
      for (const k of campos) o[k] = copiar(shape[k], v[k]);
      return o;
    },
    mergeInto: (acc, v) => {
      for (const k of campos) acc[k] = fundirEm(shape[k], acc[k], v[k]);
      return acc;
    },
  };
}

/**
 * Mapa cujas chaves são abertas (perícia, tipo de dano, bonusType) ou fechadas
 * (`Partial<Record<AttrKey, …>>`): as chaves se unem e os valores em colisão
 * são fundidos pelo combinador interno.
 *
 * Chave presente num lado só é COPIADA, nunca fundida com o neutro do interno.
 * Isso é o que permite `last` (sem neutro) e o que mantém um bônus tipado
 * negativo intacto em vez de ser cortado por um `max(0, …)`.
 */
export function byKey<M extends object>(
  inner: Combiner<NonNullable<M[keyof M]>>
): Combiner<M> {
  type V = NonNullable<M[keyof M]>;
  const comoMapa = (m: M) => m as unknown as Record<string, V>;
  const copiarMapa = (m: Record<string, V>): Record<string, V> => {
    const o: Record<string, V> = {};
    for (const k of Object.keys(m)) o[k] = copiar(inner, m[k]);
    return o;
  };
  return {
    empty: () => ({} as M),
    merge: (a, b) => {
      const out = copiarMapa(comoMapa(a));
      const mb = comoMapa(b);
      for (const k of Object.keys(mb)) {
        out[k] = temChave(out, k) ? inner.merge(out[k], mb[k]) : copiar(inner, mb[k]);
      }
      return out as unknown as M;
    },
    clone: (v) => copiarMapa(comoMapa(v)) as unknown as M,
    mergeInto: (acc, v) => {
      const ma = comoMapa(acc);
      const mv = comoMapa(v);
      for (const k of Object.keys(mv)) {
        ma[k] = temChave(ma, k) ? fundirEm(inner, ma[k], mv[k]) : copiar(inner, mv[k]);
      }
      return acc;
    },
  };
}

// ─── Derivação ──────────────────────────────────────────────────

// Um SHAPE é declarado uma vez e usado a cada resolução, então enumerar suas
// chaves toda vez é desperdício puro no caminho quente. WeakMap para não segurar
// o SHAPE vivo caso ele seja descartado.
const camposCache = new WeakMap<object, readonly PropertyKey[]>();
function camposDe<T extends object>(shape: Shape<T>): readonly (keyof T)[] {
  let ks = camposCache.get(shape);
  if (!ks) {
    ks = Object.keys(shape);
    camposCache.set(shape, ks);
  }
  return ks as readonly (keyof T)[];
}

/** O registro neutro de um SHAPE — cada campo no seu próprio zero. */
export function zeroOf<T extends object>(shape: Shape<T>): T {
  const o = {} as T;
  for (const k of camposDe(shape)) o[k] = shape[k].empty();
  return o;
}

/**
 * Funde N registros dentro de um acumulador que o CHAMADOR acabou de criar e
 * do qual ninguém mais é dono — `acc` é escrito no lugar, as partes só são
 * lidas. Receber o acumulador em vez de fabricá-lo deixa o chamador usar um
 * neutro literal (barato de alocar, e já verificado pelo compilador quando o
 * tipo de retorno é fechado) em vez do genérico montado campo a campo.
 */
export function combineInto<T extends object>(
  shape: Shape<T>,
  acc: T,
  partes: readonly T[]
): T {
  const campos = camposDe(shape);
  // Campo vazio custa um laço de zero iterações — é o que devolve ao merge
  // derivado o desempenho do merge que era escrito à mão.
  for (const p of partes) {
    for (const k of campos) acc[k] = fundirEm(shape[k], acc[k], p[k]);
  }
  return acc;
}

/** Funde N registros pelo SHAPE, partindo do neutro genérico. */
export function combineAll<T extends object>(shape: Shape<T>, partes: readonly T[]): T {
  return combineInto(shape, zeroOf(shape), partes);
}
