/**
 * Ordem de texto com números no lugar certo ("EQ-2" antes de "EQ-10").
 *
 * `a.localeCompare(b, 'pt-BR', { numeric: true })` monta um comparador novo a
 * cada chamada: ordenar os 7 mil abastecimentos levava ~420 ms num PC rápido
 * (quase 2 s num PC de obra) e travava a tela. Este comparador é montado uma
 * vez só e dá exatamente a mesma ordem (01/12/2026).
 */
export const compararComNumeros = new Intl.Collator('pt-BR', { numeric: true }).compare;
