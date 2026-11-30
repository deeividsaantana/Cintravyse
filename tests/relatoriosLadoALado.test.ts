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
  assert.match(guia, /data-testid=\{gerar \? 'relatorio-painel' : 'painel-area'\}/, 'o relatório aparece no painel ao lado da lista');
  assert.match(guia, /data-testid="relatorio-seletor"/, 'no celular a lista vira seletor');
  assert.match(guia, /tecla === 'p' \? 'pdf' : tecla === 'e' \? 'excel'/, 'Ctrl+P e Ctrl+E geram PDF e Excel');
  assert.match(guia, /renea_relatorio_aberto/, 'lembra o último relatório aberto');
});

test('App: a guia continua à vista com o relatório aberto e os módulos desenham no painel', () => {
  const app = ler('src/App.tsx');
  assert.doesNotMatch(app, /activeTab === 'relatorios' && !relAberto/);
  assert.match(app, /<RelatoriosTab podeVer=\{podeAbrir\} aberto=\{relAberto\}[^>]*onPainel=\{setPainelRelatorio\}/);
  const inicio = app.indexOf("<NoPainelDoRelatorio ativo={!!relAberto} alvo={painelRelatorio} modo={activeTab === 'relatorios' ? 'gerar' : 'ver'}>");
  const fim = app.indexOf('</NoPainelDoRelatorio>');
  assert.ok(inicio > 0 && fim > inicio, 'um painel só envolve os módulos que têm relatório');
  const trecho = app.slice(inicio, fim);
  for (const aba of ['lancamentos', 'solicitacoes', 'contratacao', 'pluviometro', 'programacao', 'controle-equipamentos', 'manutencao', 'presenca', 'estacas']) {
    assert.ok(trecho.includes(`relAberto?.aba === '${aba}'`), `${aba} fica dentro do painel`);
  }
  assert.ok(!trecho.includes('<RelatoriosTab'), 'a própria guia fica fora do painel');
});

// 30/11/2026: o Deivid reclamou que a guia Relatórios "abria vários
// dashboards". Regra: Relatórios só gera (filtros + PDF/Excel); números,
// gráficos e tabelas ficam em Dashboards > Por área, sem botão de gerar.
test('Relatórios só gera; os painéis de cada área ficam em Dashboards', () => {
  const guia = ler('src/components/RelatoriosTab.tsx');
  assert.match(guia, /<ListaComPainel \{\.\.\.props\} modo="gerar" \/>/);
  assert.match(guia, /soPainel: true/, 'o resumo de contratações não gera arquivo e só aparece em Dashboards');
  const dash = ler('src/components/DashboardsTab.tsx');
  assert.match(dash, /<ListaComPainel [^>]*modo="ver" \/>/);
  assert.match(dash, /rotulo: 'Por área'/);
  const app = ler('src/App.tsx');
  assert.match(app, /activeTab === 'relatorios' \|\| activeTab === 'dashboards' \? relatorioAberto : null/);
  assert.match(app, /<DashboardsTab[\s\S]*?onPainel=\{setPainelRelatorio\}/);
});

test('cada relatório esconde números e gráficos ao gerar e esconde os botões ao só ver', () => {
  const telas: Record<string, Array<'SoParaVer' | 'SoParaGerar'>> = {
    'src/components/MapaChuva.tsx': ['SoParaVer', 'SoParaGerar'],
    'src/components/ProgramacaoTab.tsx': ['SoParaVer', 'SoParaGerar'],
    'src/components/estacas/RelatoriosEstacas.tsx': ['SoParaVer', 'SoParaGerar'],
    'src/components/solicitacoes/RelatorioDoPeriodo.tsx': ['SoParaVer', 'SoParaGerar'],
    'src/components/ControleEquipamentosDiarioTab.tsx': ['SoParaVer', 'SoParaGerar'],
    'src/components/manutencao/RelatorioManutencaoDia.tsx': ['SoParaVer'],
    'src/components/ManutencaoTab.tsx': ['SoParaGerar'],
    'src/components/combustivel/RelatorioDiesel.tsx': ['SoParaVer', 'SoParaGerar'],
    'src/components/combustivel/ConsumoPorMaquina.tsx': ['SoParaVer', 'SoParaGerar'],
    'src/components/presenca/RelatoriosPresenca.tsx': ['SoParaVer', 'SoParaGerar'],
  };
  for (const [arquivo, marcas] of Object.entries(telas)) {
    const fonte = ler(arquivo);
    for (const marca of marcas) assert.ok(fonte.includes(`<${marca}>`), `${arquivo} usa ${marca}`);
  }
  const base = ler('src/shared/ui/RelatorioNaAba.tsx');
  assert.match(base, /useContext\(ContextoDoPainel\) === 'gerar' \? null/);
  assert.match(base, /useContext\(ContextoDoPainel\) === 'ver' \? null/);
});

// 30/11/2026: "pra que um espaço vazio?" — na guia Relatórios o relatório é um
// cartão só, do tamanho do conteúdo, sem a faixa vazia do topo do módulo.
test('guia Relatórios: um cartão só, sem faixa vazia nem cartão dentro de cartão', () => {
  const guia = ler('src/components/RelatoriosTab.tsx');
  assert.match(guia, /gerar \? 'flex min-w-0 flex-col gap-4 self-start rounded-2xl border border-slate-200 bg-white/);
  const css = ler('src/index.css');
  assert.match(css, /\[data-testid="relatorio-painel"\] \.renea-tela-cheia__topo:not\(:has\(button, input, select\)\) \{ display: none; \}/);
  assert.match(css, /\[data-testid="relatorio-painel"\] \.renea-tela-cheia :is\(section, article, header, div\)\[class\*="border"\]/);
});
