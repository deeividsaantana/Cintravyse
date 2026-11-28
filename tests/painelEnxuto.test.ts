import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// 28/11/2026: o Deivid aprovou o painel e pediu para tirar três coisas: a faixa
// de saudação ("Boa tarde, fulano"), o aviso "Sem nuvem / Tudo salvo" e o botão
// "Buscar no ERP" da barra do topo. Os cards sobem para o topo do painel.
// A busca global continua no atalho Ctrl K.
const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

test('painel abre direto nos cards, sem faixa de saudação', () => {
  const painel = ler('src/components/Dashboard.tsx');
  assert.doesNotMatch(painel, /Bom dia|Boa tarde|Boa noite|saudacao|cv-hero-floresta|Comando da obra/);
});

test('barra do topo sem aviso de nuvem e sem botão de busca', () => {
  const topo = ler('src/app/shell/DesktopTopBar.tsx');
  assert.doesNotMatch(topo, /erp-topbar__status|Tudo salvo|Buscar no ERP/);
  assert.match(topo, /erp-topbar__retry/, 'o "Tentar novamente" segue quando o envio falha');
  assert.match(topo, /erp-topbar__pending/, 'as pendências offline seguem visíveis');
});
