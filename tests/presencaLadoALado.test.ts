import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// AG-01: trava o modelo lado a lado da aba Presença (mesmo padrão da RelatoriosTab),
// sem hero escuro, sem modal de lançamento nem código morto, com seletor mobile,
// memória da última equipe e atalhos de teclado (/, setas, Enter, Ctrl+S, N, Esc).
const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

test('aba Presença: lista e lançamento lado a lado, sem hero escuro nem modal de lançamento', () => {
  const presenca = ler('src/components/ControlePresencaTab.tsx');
  assert.doesNotMatch(presenca, /cv-hero-floresta|mostrarEscalaSabado|Onde falta gente|Quem falta sempre/);
  assert.match(presenca, /lg:grid-cols-\[17rem_minmax\(0,1fr\)\]/, 'lista lateral de 17rem e detalhe ao lado');
  assert.match(presenca, /data-testid="presenca-painel-equipe"/, 'painel de detalhe/lançamento na própria tela');
  assert.match(presenca, /data-testid="presenca-equipe-seletor"/, 'no celular a lista vira seletor no topo');
  assert.match(presenca, /data-testid="presenca-todos-presentes"/, 'ação de 1 clique Marcar todos presentes');
  assert.match(presenca, /renea_presenca_equipe_aberta/, 'lembra a última equipe aberta');
});

test('aba Presença: atalhos /, setas, Enter, Ctrl+S, N e Esc continuam ligados', () => {
  const presenca = ler('src/components/ControlePresencaTab.tsx');
  assert.match(presenca, /evento\.key === '\/'/);
  assert.match(presenca, /ArrowDown.*ArrowUp/);
  assert.match(presenca, /evento\.key === 'Enter'/);
  assert.match(presenca, /evento\.key\.toLowerCase\(\) === 's'/);
  assert.match(presenca, /evento\.key === 'Escape'/);
  assert.match(presenca, /useAtalhoNovo\(/);
});
