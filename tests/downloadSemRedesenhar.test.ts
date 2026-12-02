import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mesmoConteudo, manterSeIgual, prepararTrocaDeListas, reaproveitarIguais, type MemoriaDoDownload } from '../src/cloud/reaproveitarIguais';

// 01/12/2026 (Deivid: "e travamentos também"): a cada salvamento de outro
// aparelho, o download trocava todas as listas por cópias novas e a aba aberta
// refazia tudo. O que veio igual agora continua o mesmo objeto.

test('Download: lista com o mesmo conteúdo continua a mesma lista', () => {
  const atual = [{ id: 'a', litros: 10, eventos: [{ tipo: 'X' }] }, { id: 'b', litros: 5, eventos: [] }];
  const baixada = JSON.parse(JSON.stringify(atual));
  assert.equal(reaproveitarIguais(atual, baixada), atual);
});

test('Download: na lista que mudou, só o registro alterado é objeto novo', () => {
  const atual = [{ id: 'a', litros: 10 }, { id: 'b', litros: 5 }, { id: 'c', litros: 1 }];
  const baixada = [{ id: 'novo', litros: 3 }, { id: 'a', litros: 10 }, { id: 'b', litros: 6 }];
  const resultado = reaproveitarIguais(atual, baixada);
  assert.deepEqual(resultado, baixada, 'o conteúdo é sempre o que veio da nuvem, na ordem dela');
  assert.equal(resultado[1], atual[0], 'igual: mesmo objeto');
  assert.equal(resultado[2], baixada[2], 'mudou: objeto novo');
  assert.equal(resultado[0], baixada[0]);
});

test('Download: comparação de conteúdo não se engana com campo a mais ou a menos', () => {
  assert.equal(mesmoConteudo({ a: 1, b: undefined }, { a: 1 }), false);
  assert.equal(mesmoConteudo({ a: 1, b: 2 }, { b: 2, a: 1 }), true);
  assert.equal(mesmoConteudo([1, 2], [1, 2, 3]), false);
  assert.equal(mesmoConteudo({ a: [] }, { a: {} }), false);
  assert.equal(mesmoConteudo(null, {}), false);
  assert.equal(mesmoConteudo('1', 1), false);
  const estacas = { lotes: [{ id: 'l' }], cravacoes: [] };
  assert.equal(manterSeIgual(estacas, JSON.parse(JSON.stringify(estacas))), estacas);
});

test('Download: o app usa a troca que reaproveita e lê a cópia local uma vez só', () => {
  const app = readFileSync('src/App.tsx', 'utf8');
  const inicio = app.indexOf('const handleDownloadFromSupabase');
  const fim = app.indexOf('const requestAutomaticRemoteSync', inicio);
  const download = app.slice(inicio, fim);
  assert.ok(inicio > 0 && fim > inicio);
  assert.equal((download.match(/readStoredCloudTables\(\)/g) || []).length, 1);
  assert.match(download, /setAbastecimentos\(atual => trocarLista\('abastecimentos'/);
  assert.match(download, /setControleEquipamentosDiario\(atual => trocarLista\('controleEquipamentosDiario'/);
  assert.doesNotMatch(download, /set[A-Z]\w+\(normalize\w+(<\w+>)?\(data\./, 'nenhuma lista volta a ser trocada inteira sem conferir');
});

test('Download: tabela com o mesmo texto do download anterior nem é comparada de novo', () => {
  const memoria: MemoriaDoDownload = new Map();
  const primeiro = prepararTrocaDeListas({ abastecimentos: [{ id: 'a', litros: 1 }] }, ['abastecimentos', 'obras'], memoria);
  assert.equal(primeiro.textos.has('obras'), false, 'tabela que não veio não vira texto');
  const naTela = primeiro.trocar('abastecimentos', [] as unknown[], [{ id: 'a', litros: 1 }]);
  const segundo = prepararTrocaDeListas({ abastecimentos: [{ id: 'a', litros: 1 }] }, ['abastecimentos'], memoria);
  assert.equal(segundo.trocar('abastecimentos', naTela, [{ id: 'a', litros: 1 }]), naTela);
  // Mexeram na lista da tela depois do download: compara de verdade e vale o que veio.
  const editada = [{ id: 'a', litros: 9 }];
  const terceiro = prepararTrocaDeListas({ abastecimentos: [{ id: 'a', litros: 1 }] }, ['abastecimentos'], memoria);
  assert.deepEqual(terceiro.trocar('abastecimentos', editada, [{ id: 'a', litros: 1 }]), [{ id: 'a', litros: 1 }]);
});
