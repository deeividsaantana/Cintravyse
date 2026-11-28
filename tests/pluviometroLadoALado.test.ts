import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

test('aba Pluviômetro: dias do mês e leitura lado a lado na própria tela, sem modal nem subaba única morta', () => {
  const pluv = `${ler('src/components/PluviometroTab.tsx')}\n${ler('src/components/pluviometro/PainelLeituraPluviometro.tsx')}`;
  assert.doesNotMatch(pluv, /<Modal|<AbasDaTela|text-\s/);
  assert.match(pluv, /lg:grid-cols-\[18rem_minmax\(0,1fr\)\]/, 'lista de dias à esquerda e leitura à direita');
  assert.match(pluv, /data-testid="pluviometro-painel-dia"/, 'formulário aberto direto na tela');
  assert.match(pluv, /data-testid="pluviometro-dia-seletor"/, 'no celular a lista de dias vira seletor no topo');
  assert.match(pluv, /data-testid="pluviometro-dia-seco"/, 'atalho de 1 clique Dia sem chuva (0 mm)');
  assert.match(pluv, /renea_pluviometro_dia_aberto/, 'lembra o último dia selecionado');
});

test('aba Pluviômetro: atalhos /, setas, Enter, Ctrl+S, N e Esc continuam ligados', () => {
  const pluv = `${ler('src/components/PluviometroTab.tsx')}\n${ler('src/components/pluviometro/PainelLeituraPluviometro.tsx')}`;
  assert.match(pluv, /evento\.key === '\/'/);
  assert.match(pluv, /ArrowDown.*ArrowUp/);
  assert.match(pluv, /event(?:o)?\.key === 'Enter'/);
  assert.match(pluv, /evento\.key\.toLowerCase\(\) === 's'/);
  assert.match(pluv, /evento\.key === 'Escape'/);
  assert.match(pluv, /useAtalhoNovo\(/);
});
