import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ABAS_AJUSTAVEIS } from '../src/utils/regrasDeAcesso';

// Fase 2 (03/12/2026): o banco confere perfil e regras do painel Dev em toda
// gravação. Primeiro só registra; recusar é um passo separado.
const sql = readFileSync(new URL('../supabase/migrations/202612030005_trava_de_acesso_registrando.sql', import.meta.url), 'utf8')
  .split('\n').filter(linha => !linha.trimStart().startsWith('--')).join('\n');

test('trava de acesso: começa só registrando', () => {
  assert.match(sql, /create or replace function public\.erp_trava_de_acesso_modo\(\)[\s\S]*?select 'registrar'::text;/);
});

test('trava de acesso: os dois caminhos de gravação conferem', () => {
  assert.match(sql, /v_separadas_mudadas := public\.erp_mudancas_separadas\(p_organization_id, p_changes, v_original\);/);
  assert.match(sql, /perform public\.erp_conferir_acesso\(p_organization_id, v_original \|\| v_cadastros_antes, null, p_changes, v_separadas_mudadas\);/);
  assert.match(sql, /perform public\.erp_conferir_acesso\(p_organization_id, v_current_payload, p_payload, null, null\);/);
  const antes = sql.indexOf('v_separadas_mudadas := public.erp_mudancas_separadas');
  const primeiraMudanca = sql.indexOf('delete from public.erp_registros registro');
  assert.ok(antes > 0 && primeiraMudanca > antes, 'o que vai mudar é medido antes de gravar');
});

test('trava de acesso: regra do painel Dev vale por cima do perfil', () => {
  assert.match(sql, /from public\.erp_access_rules regra[\s\S]*?public\.erp_acoes_padrao\(p_perfil, p_aba\)/);
});

test('trava de acesso: no modo registrar, erro interno nunca derruba o salvamento', () => {
  assert.match(sql, /exception when others then\s*if v_modo = 'recusar' then\s*raise;\s*end if;\s*return;/);
});

test('trava de acesso: perfil vem do app_metadata, que só o sistema muda', () => {
  assert.match(sql, /auth\.jwt\(\) -> 'app_metadata' ->> 'role'/);
  assert.doesNotMatch(sql, /user_metadata/);
});

test('trava de acesso: tabela de registro e funções fechadas para o app', () => {
  assert.match(sql, /alter table public\.erp_acesso_fora_da_regra enable row level security;/);
  assert.match(sql, /revoke all on public\.erp_acesso_fora_da_regra from anon, authenticated;/);
  for (const funcao of ['erp_conferir_acesso', 'erp_perfil_de_acesso', 'erp_acoes_da_pessoa', 'erp_mudancas_por_tabela', 'erp_mudancas_pedidas', 'erp_mudancas_separadas']) {
    assert.match(sql, new RegExp(`revoke all on function public\\.${funcao}\\([^)]*\\) from public, anon, authenticated;`));
  }
});

test('trava de acesso: toda aba citada no mapa existe no painel Dev', () => {
  const mapa = sql.slice(sql.indexOf('function public.erp_abas_da_colecao'), sql.indexOf('function public.erp_perfil_de_acesso'));
  const listas = [...mapa.matchAll(/then array\[([^\]]*)\]/g)].map(m => m[1]).join(',');
  const abas = new Set([...listas.matchAll(/'([a-z-]+)'/g)].map(m => m[1]));
  assert.ok(abas.size >= 8, 'o mapa tem as abas');
  const conhecidas = new Set([...ABAS_AJUSTAVEIS.map(aba => aba.id), 'dev']);
  for (const aba of abas) assert.ok(conhecidas.has(aba), `aba desconhecida no mapa: ${aba}`);
});
