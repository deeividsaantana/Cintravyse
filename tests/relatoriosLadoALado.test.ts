import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// 28/11/2026: o Deivid pediu que a guia Relatórios gere o relatório ali mesmo,
// sem virar atalho para outra tela. A lista fica à esquerda e o relatório
// escolhido aparece à direita; atalhos "/", setas, Ctrl+P (PDF) e Ctrl+E (Excel).
const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

test('guia Relatórios: lista e relatório lado a lado, sem cartões nem faixa verde', () => {
  const guia = ler('src/components/RelatoriosTab.tsx');
  assert.doesNotMatch(guia, /cv-hero-floresta|data-relatorio-card|Abrir <ArrowUpRight/);
  assert.match(guia, /data-testid="relatorio-painel"/, 'o relatório aparece no painel ao lado da lista');
  assert.match(guia, /data-testid="relatorio-seletor"/, 'no celular a lista vira seletor');
  assert.match(guia, /tecla === 'p' \? 'pdf' : tecla === 'e' \? 'excel'/, 'Ctrl+P e Ctrl+E geram PDF e Excel');
  assert.match(guia, /renea_relatorio_aberto/, 'lembra o último relatório aberto');
});

test('App: a guia continua à vista com o relatório aberto e os módulos desenham no painel', () => {
  const app = ler('src/App.tsx');
  assert.doesNotMatch(app, /activeTab === 'relatorios' && !relAberto/);
  assert.match(app, /<RelatoriosTab podeVer=\{podeAbrir\} aberto=\{relAberto\}[^>]*onPainel=\{setPainelRelatorio\}/);
  const inicio = app.indexOf('<NoPainelDoRelatorio ativo={!!relAberto} alvo={painelRelatorio}>');
  const fim = app.indexOf('</NoPainelDoRelatorio>');
  assert.ok(inicio > 0 && fim > inicio, 'um painel só envolve os módulos que têm relatório');
  const trecho = app.slice(inicio, fim);
  for (const aba of ['lancamentos', 'solicitacoes', 'contratacao', 'pluviometro', 'programacao', 'controle-equipamentos', 'manutencao', 'presenca', 'estacas']) {
    assert.ok(trecho.includes(`relAberto?.aba === '${aba}'`), `${aba} fica dentro do painel`);
  }
  assert.ok(!trecho.includes('<RelatoriosTab'), 'a própria guia fica fora do painel');
});
