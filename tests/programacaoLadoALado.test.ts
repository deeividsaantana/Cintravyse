import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

// 30/11/2026 (Deivid): padrão Pedra & Floresta.
test('Programação: em Atividades, lista e ficha lado a lado no computador largo', () => {
  const aba = ler('src/components/ProgramacaoTab.tsx');
  const lado = ler('src/components/programacao/AtividadesLadoALado.tsx');
  const form = ler('src/components/programacao/AtividadeForm.tsx');
  assert.match(aba, /useTelaLarga\('\(min-width: 1280px\)'\) && aba === 'lista'/);
  assert.match(lado, /xl:grid-cols-\[minmax\(0,1fr\)_30rem\]/);
  assert.match(form, /data-lancamento=\{painel \? undefined : ""\}/, 'no painel o menu não some');
  assert.match(form, /@container/);
});
