import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

// 30/11/2026 (Deivid): padrão Pedra & Floresta, fila à esquerda e pedido aberto à direita.
test('Solicitações: no computador a fila fica à esquerda e o pedido aberto à direita', () => {
  const aba = ler('src/components/SolicitacoesTab.tsx');
  const lado = ler('src/components/solicitacoes/PedidosLadoALado.tsx');
  assert.match(aba, /useTelaLarga\("\(min-width: 1024px\)"\)/);
  assert.match(aba, /<PedidosLadoALado/);
  assert.match(lado, /lg:grid-cols-\[21rem_minmax\(0,1fr\)\]/);
  assert.match(lado, /renea_solicitacao_aberta/, 'lembra o último pedido aberto');
  assert.doesNotMatch(aba, /Modo de visualização|setModo/, 'sem botão Cards/Lista no computador');
});

test('Solicitações: atalhos /, setas, Enter e Esc na fila', () => {
  const lado = ler('src/components/solicitacoes/PedidosLadoALado.tsx');
  assert.match(lado, /evento\.key === "\/"/);
  assert.match(lado, /ArrowDown.*ArrowUp/);
  assert.match(lado, /evento\.key === "Enter"/);
  assert.match(lado, /evento\.key === "Escape"/);
});

test('Solicitações: aprovar não espera mais 650 ms de propósito', () => {
  assert.doesNotMatch(ler('src/components/solicitacoes/DetalheSolicitacao.tsx'), /setTimeout\(resolve, 650\)/);
});
