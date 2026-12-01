import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { compararComNumeros } from '../src/utils/compararTexto';

// localeCompare com opções monta um comparador a cada chamada: ordenar 7 mil
// abastecimentos levava ~420 ms (quase 2 s num PC de obra).
test('Ordem com números: mesmo resultado do localeCompare, sem o custo', () => {
  const textos = ['EQ-10', 'eq-2', 'EQ-2', 'Árvore', 'arvore', 'B', 'a', '2026-11-0207:00', '2026-11-027:00', '', 'CB 100', 'CB 20'];
  const antes = [...textos].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  assert.deepEqual([...textos].sort(compararComNumeros), antes);
});

test('Ordem com números: nenhum localeCompare com opções volta para o código', () => {
  const arquivos: string[] = [];
  const andar = (pasta: string) => readdirSync(pasta).forEach(nome => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) andar(caminho);
    else if (/\.tsx?$/.test(nome) && !caminho.endsWith('compararTexto.ts')) arquivos.push(caminho);
  });
  andar('src');
  const achados = arquivos.filter(arquivo => /localeCompare\([^;]*,\s*['"]pt-BR['"]\s*,\s*\{/.test(readFileSync(arquivo, 'utf8')));
  assert.deepEqual(achados, [], 'use compararComNumeros de src/utils/compararTexto');
});
