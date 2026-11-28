import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { substituirClienteSupabase } from '../api/_shared/supabase-admin.js';
import { assertProcurementPermission, procurementActorFromStaff } from '../api/_shared/procurement-authorization.js';
import { handler } from '../api/dev-acessos.js';

const DEV = '11111111-1111-4111-8111-111111111111';
const ALVO = '22222222-2222-4222-8222-222222222222';

const comFlag = <T>(valor: string | undefined, fn: () => T): T => {
  const antes = process.env.COMPRAS_PAPEL_POR_NOME;
  if (valor === undefined) delete process.env.COMPRAS_PAPEL_POR_NOME;
  else process.env.COMPRAS_PAPEL_POR_NOME = valor;
  try {
    return fn();
  } finally {
    if (antes === undefined) delete process.env.COMPRAS_PAPEL_POR_NOME;
    else process.env.COMPRAS_PAPEL_POR_NOME = antes;
  }
};

test('AG-07 (a): com COMPRAS_PAPEL_POR_NOME=nao, quem só tem nome "Bruno" NÃO aprova nem cancela', () => {
  comFlag('nao', () => {
    const ator = procurementActorFromStaff({ uid: 'u-bruno-falso', name: 'Bruno', role: 'gestor' });
    assert.equal(ator.role, 'visualizador');
    for (const acao of ['approve', 'cancel', 'sign', 'comment'] as const) {
      assert.throws(() => assertProcurementPermission(ator, acao), /403/, acao);
    }
    const sergioFalso = procurementActorFromStaff({ uid: 'u-sergio-falso', name: 'Sérgio', role: 'operador' });
    assert.throws(() => assertProcurementPermission(sergioFalso, 'dispatch'), /403/);
  });
});

test('AG-07 (b): quem tem procurement_role=aprovador em app_metadata aprova independente do nome', () => {
  comFlag('nao', () => {
    const aprovador = procurementActorFromStaff({
      uid: 'u-gestora',
      name: 'Mariana Souza',
      role: 'gestor',
      procurementRole: 'aprovador',
    });
    assert.equal(aprovador.role, 'aprovador');
    assert.equal(aprovador.fromAppMetadata, true);
    for (const acao of ['approve', 'cancel', 'sign', 'comment', 'view'] as const) {
      assert.doesNotThrow(() => assertProcurementPermission(aprovador, acao), acao);
    }
  });
});

test('AG-07 (c): leitura/viewer nunca escala mesmo com procurement_role ou nome privilegiado', () => {
  for (const flag of ['sim', 'nao']) {
    comFlag(flag, () => {
      const leituraComMeta = procurementActorFromStaff({
        uid: 'u-leitura',
        name: 'Bruno',
        role: 'leitura',
        procurementRole: 'aprovador',
      });
      assert.equal(leituraComMeta.role, 'visualizador');
      assert.throws(() => assertProcurementPermission(leituraComMeta, 'approve'), /403/);

      const viewerComMeta = procurementActorFromStaff({
        uid: 'u-viewer',
        name: 'Sérgio',
        role: 'viewer',
        procurementRole: 'suprimentos',
      });
      assert.equal(viewerComMeta.role, 'visualizador');
      assert.throws(() => assertProcurementPermission(viewerComMeta, 'quote'), /403/);
    });
  }
});

const criarClientePainel = (ehDev: boolean) => {
  const usuarios = new Map<string, { id: string; email: string; user_metadata: Record<string, unknown>; app_metadata: Record<string, unknown> }>([
    [DEV, { id: DEV, email: 'dev@renea', user_metadata: { full_name: 'Dono' }, app_metadata: { role: 'admin' } }],
    [ALVO, { id: ALVO, email: 'alvo@renea', user_metadata: { full_name: 'Alvo' }, app_metadata: { role: 'gestor', organization_id: 'renea' } }],
  ]);
  const rpcs: Array<{ nome: string; args: Record<string, unknown> }> = [];
  const consulta = (linhas: unknown[]) => {
    const builder: Record<string, unknown> = {};
    for (const metodo of ['select', 'eq', 'limit']) builder[metodo] = () => builder;
    builder.maybeSingle = () => Promise.resolve({ data: linhas[0] ?? null, error: null });
    return builder;
  };
  return {
    usuarios,
    rpcs,
    auth: {
      getUser: async () => ({ data: { user: usuarios.get(DEV)! }, error: null }),
      admin: {
        getUserById: async (id: string) => ({ data: { user: usuarios.get(id) ?? null }, error: null }),
        updateUserById: async (id: string, changes: { app_metadata?: Record<string, unknown> }) => {
          const u = usuarios.get(id)!;
          if (changes.app_metadata) u.app_metadata = { ...changes.app_metadata };
          return { data: { user: u }, error: null };
        },
        listUsers: async () => ({ data: { users: [...usuarios.values()] }, error: null }),
      },
    },
    from: (tabela: string) => consulta(tabela === 'organization_members' ? [{ organization_id: 'renea', role: 'admin', user_id: ALVO }] : []),
    rpc: async (nome: string, args: Record<string, unknown>) => {
      rpcs.push({ nome, args });
      if (nome === 'erp_is_dev') return { data: ehDev, error: null };
      if (nome === 'erp_dev_panel') {
        return {
          data: {
            me: DEV,
            people: [{ user_id: ALVO, name: 'Alvo', email: 'alvo@renea', membership: 'editor', claimed_role: 'gestor', active: true, last_sign_in_at: null, dev: false }],
            rules: [],
            hiring: [],
            audit: [],
          },
          error: null,
        };
      }
      return { data: 42, error: null };
    },
  };
};

const evento = (method: string, body?: unknown) => ({
  httpMethod: method,
  headers: { authorization: 'Bearer token' },
  body: body ? JSON.stringify(body) : '',
});

test('AG-07 (d): ação compras do painel Dev recusa quem não é dono, valida lista e grava app_metadata preservando campos', async () => {
  const naoDev = criarClientePainel(false);
  substituirClienteSupabase(naoDev);
  try {
    const negado = await handler(evento('POST', { action: 'compras', user_id: ALVO, role: 'aprovador' }));
    assert.equal(negado.statusCode, 403);
    assert.equal(naoDev.usuarios.get(ALVO)!.app_metadata.procurement_role, undefined);
  } finally {
    substituirClienteSupabase(null);
  }

  const dev = criarClientePainel(true);
  substituirClienteSupabase(dev);
  try {
    const invalido = await handler(evento('POST', { action: 'compras', user_id: ALVO, role: 'superadmin' }));
    assert.equal(invalido.statusCode, 422);

    const ok = await handler(evento('POST', { action: 'compras', user_id: ALVO, role: 'suprimentos' }));
    assert.equal(ok.statusCode, 200);
    assert.deepEqual(dev.usuarios.get(ALVO)!.app_metadata, {
      role: 'gestor',
      organization_id: 'renea',
      procurement_role: 'suprimentos',
    });

    const repetido = await handler(evento('POST', { action: 'compras', user_id: ALVO, role: 'suprimentos' }));
    assert.equal(repetido.statusCode, 409);

    const painel = await handler(evento('GET'));
    assert.equal(painel.statusCode, 200);
    const dados = JSON.parse(painel.body).data;
    assert.equal(dados.people[0].procurement_role, 'suprimentos');

    const limpar = await handler(evento('POST', { action: 'compras', user_id: ALVO, role: null }));
    assert.equal(limpar.statusCode, 200);
    assert.equal(dev.usuarios.get(ALVO)!.app_metadata.procurement_role, null);

    const registro = dev.rpcs.find(c => c.nome === 'record_erp_access_change');
    assert.ok(registro, 'registra mudança no histórico');
  } finally {
    substituirClienteSupabase(null);
  }

  const devTab = fs.readFileSync('src/components/DevTab.tsx', 'utf8');
  assert.match(devTab, /Papel em Compras/);
  assert.match(devTab, /mudarComprasDaPessoa/);
  assert.match(devTab, /procurement_role/);
  const renderYaml = fs.readFileSync('render.yaml', 'utf8');
  assert.match(renderYaml, /key:\s*COMPRAS_PAPEL_POR_NOME/);
});
