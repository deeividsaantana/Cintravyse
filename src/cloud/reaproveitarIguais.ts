/**
 * Download da nuvem sem travar a tela (01/12/2026).
 *
 * Cada vez que alguém salva em outro aparelho, este baixa a obra inteira
 * (~25 mil registros) e trocava TODAS as listas por cópias novas, mesmo as que
 * não mudaram. Para o React, lista nova é lista diferente: a aba aberta
 * refazia todas as contas e redesenhava tudo. Medido com a frota e o diesel
 * reais (CPU 4x mais lenta, como um PC de obra): Combustível 260 a 310 ms e
 * Frotas 220 a 280 ms de tela parada a cada download.
 *
 * Aqui o que veio igual continua sendo o mesmo objeto de antes: a lista sem
 * mudança volta inteira como estava (o React nem redesenha), e na lista que
 * mudou só os registros alterados são objetos novos.
 */

/** Compara conteúdo de dados vindos de JSON (texto, número, lista, objeto). */
export const mesmoConteudo = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    // NaN nunca vem do JSON; o resto é comparação direta.
    return false;
  }
  const listaA = Array.isArray(a);
  if (listaA !== Array.isArray(b)) return false;
  if (listaA) {
    const x = a as unknown[];
    const y = b as unknown[];
    if (x.length !== y.length) return false;
    for (let i = 0; i < x.length; i += 1) if (!mesmoConteudo(x[i], y[i])) return false;
    return true;
  }
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  let quantos = 0;
  for (const chave in x) {
    if (!Object.hasOwn(x, chave)) continue;
    quantos += 1;
    if (!Object.hasOwn(y, chave) || !mesmoConteudo(x[chave], y[chave])) return false;
  }
  for (const chave in y) if (Object.hasOwn(y, chave)) quantos -= 1;
  return quantos === 0;
};

const idDe = (item: unknown): string => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return '';
  const id = (item as { id?: unknown }).id;
  return typeof id === 'string' ? id : '';
};

/**
 * Devolve `novo` reaproveitando o que já existia em `atual`:
 * - mesmo conteúdo, mesma ordem → devolve `atual` (mesma lista);
 * - senão, uma lista na ordem de `novo` em que cada registro igual ao de
 *   mesmo id em `atual` é o objeto antigo.
 * O conteúdo do resultado é sempre igual ao de `novo`.
 */
export const reaproveitarIguais = <T>(atual: readonly T[], novo: T[]): T[] => {
  if (atual === novo) return novo;
  if (atual.length === novo.length) {
    let iguais = true;
    for (let i = 0; i < novo.length; i += 1) {
      if (atual[i] !== novo[i] && !mesmoConteudo(atual[i], novo[i])) { iguais = false; break; }
    }
    if (iguais) return atual as T[];
  }
  const antigos = new Map<string, T>();
  for (const item of atual) {
    const id = idDe(item);
    if (id) antigos.set(id, item);
  }
  if (antigos.size === 0) return novo;
  return novo.map(item => {
    const antigo = antigos.get(idDe(item));
    return antigo !== undefined && mesmoConteudo(antigo, item) ? antigo : item;
  });
};

/** Objeto (não lista) igual ao atual continua o mesmo; senão vale o novo. */
export const manterSeIgual = <T>(atual: T, novo: T): T => (mesmoConteudo(atual, novo) ? atual : novo);

/** Texto de cada tabela no último download e a lista que foi para a tela com ele. */
export type MemoriaDoDownload = Map<string, { texto: string; lista: unknown }>;

/**
 * Cada tabela do download vira texto uma vez só (`textos`, que também é o que
 * se grava no aparelho). `trocar` decide a lista que vai para a tela: se veio
 * com o mesmo texto do download anterior e ninguém mexeu nela desde então (é o
 * mesmo objeto), fica como está, sem comparar registro por registro.
 */
export const prepararTrocaDeListas = (data: Record<string, unknown>, chaves: readonly string[], memoria: MemoriaDoDownload) => {
  const textos = new Map<string, string>();
  for (const chave of chaves) {
    if (Array.isArray(data[chave])) textos.set(chave, JSON.stringify(data[chave]));
  }
  const trocar = <T>(chave: string, atual: T[], nova: T[]): T[] => {
    const texto = textos.get(chave);
    const anterior = memoria.get(chave);
    const lista = anterior && texto !== undefined && anterior.texto === texto && anterior.lista === atual
      ? atual
      : reaproveitarIguais(atual, nova);
    if (texto !== undefined) memoria.set(chave, { texto, lista });
    return lista;
  };
  return { textos, trocar };
};
