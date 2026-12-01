import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { COORDENADA_PADRAO_OBRA, descreverCodigoWmo, interpretarOpenMeteo, nomearLocalDaObra } from '../src/utils/climaObra';

// 28/11/2026: o Deivid pediu para manter a faixa verde (cv-hero-floresta) no
// Painel, porém SEM saudação ("Boa tarde, usuário") e SEM duplicações do menu,
// exibindo o clima e a previsão de chuva pelo GPS (fallback Suzano / Itaquaquecetuba / Mogi).
const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

// 01/12/2026: o Deivid tirou a faixa de clima por GPS (a localização não era
// real). No lugar ficou a faixa "Hoje", com a chuva registrada no pluviômetro
// e o botão Registrar pluviômetro. Sem saudação e sem GPS.
test('painel sem GPS nem nomes de cidade, com a faixa Hoje e o pluviômetro', () => {
  const painel = ler('src/components/Dashboard.tsx');
  assert.doesNotMatch(painel, /Bom dia|Boa tarde|Boa noite|saudacao|Atalhos do turno/);
  assert.doesNotMatch(painel, /GPS|useClimaDaObra|Eixo Suzano|painel-clima-gps/);
  assert.match(painel, /aria-label="Hoje"/);
  assert.match(painel, /Registrar pluviômetro/);
});

test('clima da obra interpreta Open-Meteo sem inventar zero quando falta dado e nomeia Suzano/Itaquá/Mogi', () => {
  assert.equal(nomearLocalDaObra(COORDENADA_PADRAO_OBRA, 'obra'), 'Eixo Suzano · Itaquaquecetuba · Mogi');
  assert.equal(nomearLocalDaObra({ latitude: -23.541, longitude: -46.311 }, 'gps'), 'Suzano · GPS');
  assert.equal(nomearLocalDaObra({ latitude: -23.488, longitude: -46.349 }, 'gps'), 'Itaquaquecetuba · GPS');
  assert.equal(nomearLocalDaObra({ latitude: -23.523, longitude: -46.19 }, 'gps'), 'Mogi das Cruzes · GPS');

  const vazio = interpretarOpenMeteo(null, COORDENADA_PADRAO_OBRA, 'obra');
  assert.equal(vazio.temperaturaC, null);
  assert.equal(vazio.probabilidadeChuvaPct, null);
  assert.equal(vazio.chuvaPrevistaHojeMm, null);

  const chuva = interpretarOpenMeteo({
    current: { temperature_2m: 23.6, precipitation: 2.4, weather_code: 63 },
    daily: { precipitation_probability_max: [80], precipitation_sum: [14.26] },
  }, { latitude: -23.541, longitude: -46.311 }, 'gps');
  assert.equal(chuva.temperaturaC, 24);
  assert.equal(chuva.condicao, 'Chuva moderada');
  assert.equal(chuva.chovendoAgora, true);
  assert.equal(chuva.probabilidadeChuvaPct, 80);
  assert.equal(chuva.chuvaPrevistaHojeMm, 14.3);
  assert.equal(descreverCodigoWmo(0).condicao, 'Céu limpo');
});

test('barra do topo sem aviso de nuvem e sem botão de busca', () => {
  const topo = ler('src/app/shell/DesktopTopBar.tsx');
  assert.doesNotMatch(topo, /erp-topbar__status|Tudo salvo|Buscar no ERP/);
  assert.match(topo, /erp-topbar__retry/, 'o "Tentar novamente" segue quando o envio falha');
  assert.match(topo, /erp-topbar__pending/, 'as pendências offline seguem visíveis');
});
