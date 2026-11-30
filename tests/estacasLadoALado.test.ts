import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

// 30/11/2026 (Deivid): padrão Pedra & Floresta, cortina e cravação na mesma tela.
test('Estacas: no computador largo a cravação fica ao lado da cortina', () => {
  const aba = ler('src/components/EstacasTab.tsx');
  const form = ler('src/components/estacas/FormCravacao.tsx');
  assert.match(aba, /useTelaLarga\('\(min-width: 1280px\)'\)/);
  assert.match(aba, /xl:grid-cols-\[minmax\(0,1fr\)_25rem\]/);
  assert.match(aba, /escolherSecao\(painel \? 'visao' : 'cravar'\)/, 'clicar na estaca abre ao lado, sem trocar de tela');
  assert.match(form, /data-lancamento=\{painel \? undefined : ""\}/, 'no painel o menu não some');
});
