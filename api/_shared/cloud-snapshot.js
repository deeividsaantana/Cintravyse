import { getSupabaseAdmin } from './supabase-admin.js';

// Os links de campo leem o mesmo retrato que o app publica em erp_snapshots.
// Antes liam o formato antigo do Firestore em legacy_documents, que ninguém
// atualiza desde a mudança para o Supabase (08/10/2026).
const SNAPSHOT_TABLE = 'erp_snapshots';
// Coleções que saíram do bloco moram uma linha por registro aqui
// (migrações 202611150003, 202612030001 e 202612030003).
const REGISTROS_TABLE = 'erp_registros';
const REGISTROS_PAGE = 1000;
const SNAPSHOT_CACHE_TTL_MS = 30_000;
const NOME_DE_TABELA = /^[A-Za-z][A-Za-z0-9_]*$/;
const snapshotCache = new Map();
const snapshotRequests = new Map();

const organizationId = () => process.env.SUPABASE_ORGANIZATION_ID || 'renea';

/** Pede ao banco só as chaves do retrato que o link usa, não o JSON inteiro. */
export const selecaoDoRetrato = tables => {
  if (!tables) return 'payload';
  for (const table of tables) {
    if (!NOME_DE_TABELA.test(table)) throw new Error(`Tabela do retrato inválida: ${table}`);
  }
  return tables.map(table => `${table}:payload->${table}`).join(',');
};

/**
 * Lê de erp_registros as coleções que não vieram no bloco, na mesma ordem em
 * que o banco monta o bloco (ordem, id). Coleção sem nenhuma linha fica fora
 * da resposta, como uma chave ausente no bloco.
 */
export const lerColecoesSeparadas = async (client, colecoes) => {
  const listas = {};
  if (!colecoes.length) return listas;
  for (let inicio = 0; ; inicio += REGISTROS_PAGE) {
    const { data, error } = await client
      .from(REGISTROS_TABLE)
      .select('colecao,registro')
      .eq('organization_id', organizationId())
      .in('colecao', colecoes)
      .order('colecao')
      .order('ordem')
      .order('id')
      .range(inicio, inicio + REGISTROS_PAGE - 1);
    if (error) throw error;
    for (const linha of data || []) {
      (listas[linha.colecao] ||= []).push(linha.registro);
    }
    if (!data || data.length < REGISTROS_PAGE) break;
  }
  return listas;
};

const loadCloudSnapshotUncached = async (tables, options = {}) => {
  const client = options.client || getSupabaseAdmin();
  const { data, error } = await client
    .from(SNAPSHOT_TABLE)
    .select(selecaoDoRetrato(tables))
    .eq('organization_id', organizationId())
    .maybeSingle();
  if (error) throw error;
  if (!data) return {};
  if (!tables) return data.payload && typeof data.payload === 'object' ? data.payload : {};
  const snapshot = {};
  const faltando = [];
  for (const table of tables) {
    if (Array.isArray(data[table])) snapshot[table] = data[table];
    else faltando.push(table);
  }
  return { ...snapshot, ...(await lerColecoesSeparadas(client, faltando)) };
};

export const loadCloudSnapshot = async (_database, requestedTables, options = {}) => {
  const cacheTtlMs = Number.isFinite(options.cacheTtlMs)
    ? Math.max(0, options.cacheTtlMs)
    : SNAPSHOT_CACHE_TTL_MS;
  const tables = Array.isArray(requestedTables) && requestedTables.length > 0
    ? [...new Set(requestedTables)].sort()
    : null;
  const cacheKey = tables ? tables.join(',') : '*';
  const cached = snapshotCache.get(cacheKey);
  if (cacheTtlMs > 0 && cached && Date.now() < cached.until) return cached.data;
  const pending = snapshotRequests.get(cacheKey);
  if (pending) return pending;

  const request = loadCloudSnapshotUncached(tables, options)
    .then(data => {
      if (cacheTtlMs > 0) snapshotCache.set(cacheKey, { data, until: Date.now() + cacheTtlMs });
      return data;
    })
    .finally(() => snapshotRequests.delete(cacheKey));
  snapshotRequests.set(cacheKey, request);
  return request;
};
