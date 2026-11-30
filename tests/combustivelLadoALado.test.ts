import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

// 30/11/2026 (Deivid): padrão Pedra & Floresta, lista e lançamento na mesma tela.
test('Combustível: no computador largo o lançamento fica fixo ao lado da lista', () => {
  const aba = ler('src/components/CombustivelOperacionalTab.tsx');
  const form = ler('src/components/combustivel/LancamentoCombustivel.tsx');
  assert.match(aba, /useTelaLarga\('\(min-width: 1280px\)'\)/);
  assert.match(aba, /xl:grid-cols-\[minmax\(0,1fr\)_27rem\]/);
  assert.match(aba, /data-testid="combustivel-painel-lancar"/);
  assert.match(aba, /setView\(painelFixo \? 'historico' : 'novo'\)/, 'N e Editar abrem no painel, sem trocar de tela');
  assert.match(form, /@container/, 'o formulário se ajusta à largura do painel');
  assert.match(form, /focarAoAbrir/, 'abrir a aba não rouba o foco');
});
