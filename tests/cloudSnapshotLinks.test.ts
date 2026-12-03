import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCloudSnapshot, selecaoDoRetrato } from '../api/_shared/cloud-snapshot.js';

type Linha = { colecao: string; registro: unknown };
const fakeClient = (row: unknown, chamadas: string[] = [], linhas: Linha[] = []) => ({
  from(tabela: string) {
    chamadas.push(`from:${tabela}`);
    let colecoes: string[] = [];
    let faixa: [number, number] = [0, Infinity];
    const consulta = {
      select(colunas: string) { chamadas.push(`select:${colunas}`); return consulta; },
      eq(coluna: string, valor: string) { chamadas.push(`eq:${coluna}=${valor}`); return consulta; },
      in(coluna: string, valores: string[]) { chamadas.push(`in:${coluna}=${valores.join(',')}`); colecoes = valores; return consulta; },
      order(coluna: string) { chamadas.push(`order:${coluna}`); return consulta; },
      range(de: number, ate: number) { faixa = [de, ate]; return consulta; },
      maybeSingle: async () => ({ data: row, error: null }),
      then(resolve: (valor: { data: Linha[]; error: null }) => unknown) {
        const dados = linhas.filter(linha => colecoes.includes(linha.colecao)).slice(faixa[0], faixa[1] + 1);
        return Promise.resolve({ data: dados, error: null }).then(resolve);
      },
    };
    return consulta;
  },
});

test('links de campo leem as chaves pedidas do retrato publicado pelo app', async () => {
  const chamadas: string[] = [];
  const snapshot = await loadCloudSnapshot(null, ['gruposEquipe', 'funcionarios'], {
    cacheTtlMs: 0,
    client: fakeClient({ funcionarios: [{ id: 'f1' }], gruposEquipe: [{ id: 'g1', token: 't' }] }, chamadas),
  });
  assert.deepEqual(snapshot, { funcionarios: [{ id: 'f1' }], gruposEquipe: [{ id: 'g1', token: 't' }] });
  assert.ok(chamadas.includes('from:erp_snapshots'));
  assert.ok(chamadas.includes('select:funcionarios:payload->funcionarios,gruposEquipe:payload->gruposEquipe'));
  assert.ok(chamadas.includes('eq:organization_id=renea'));
});

test('chave ausente no retrato some da resposta em vez de virar lista inventada', async () => {
  const snapshot = await loadCloudSnapshot(null, ['etapas', 'materiaisCadastro'], {
    cacheTtlMs: 0,
    client: fakeClient({ etapas: null, materiaisCadastro: [{ id: 'm1' }] }),
  });
  assert.deepEqual(snapshot, { materiaisCadastro: [{ id: 'm1' }] });
});

test('sem retrato na nuvem devolve vazio', async () => {
  const snapshot = await loadCloudSnapshot(null, ['obras'], { cacheTtlMs: 0, client: fakeClient(null) });
  assert.deepEqual(snapshot, {});
});

test('nome de tabela estranho não entra na consulta', () => {
  assert.throws(() => selecaoDoRetrato(['obras,payload']));
  assert.equal(selecaoDoRetrato(null), 'payload');
});

test('cadastro que saiu do bloco vem de erp_registros, na ordem do banco', async () => {
  const chamadas: string[] = [];
  const snapshot = await loadCloudSnapshot(null, ['gruposEquipe', 'funcionarios'], {
    cacheTtlMs: 0,
    client: fakeClient({ funcionarios: null, gruposEquipe: [{ id: 'g1' }] }, chamadas, [
      { colecao: 'funcionarios', registro: { id: 'f1' } },
      { colecao: 'funcionarios', registro: { id: 'f2' } },
    ]),
  });
  assert.deepEqual(snapshot, { gruposEquipe: [{ id: 'g1' }], funcionarios: [{ id: 'f1' }, { id: 'f2' }] });
  assert.ok(chamadas.includes('from:erp_registros'));
  assert.ok(chamadas.includes('in:colecao=funcionarios'));
  assert.ok(chamadas.includes('order:ordem'));
});

test('tudo no bloco: não consulta erp_registros', async () => {
  const chamadas: string[] = [];
  await loadCloudSnapshot(null, ['obras'], { cacheTtlMs: 0, client: fakeClient({ obras: [] }, chamadas) });
  assert.ok(!chamadas.includes('from:erp_registros'));
});
