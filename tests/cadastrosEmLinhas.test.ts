import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Fase 1 (03/12/2026): equipamentos e funcionários em linhas próprias, sem
// perder as travas de perfil, de "apagar de vez" e de matrícula repetida.
const ler = (nome: string) => readFileSync(new URL(`../supabase/migrations/${nome}`, import.meta.url), 'utf8')
  .split('\n').filter(linha => !linha.trimStart().startsWith('--')).join('\n');
const travas = ler('202612030002_travas_com_cadastros_em_linhas.sql');
const cadastros = ler('202612030003_equipamentos_funcionarios_em_linhas.sql');

test('travas comparam o bloco junto com as listas que moram em erp_registros', () => {
  assert.match(travas, /v_cadastros_antes := public\.erp_listas_separadas\(p_organization_id, v_original, public\.erp_colecoes_com_trava\(\)\);/);
  assert.match(travas, /perform public\.erp_recusar_por_perfil\(p_organization_id, v_original \|\| v_cadastros_antes, v_payload \|\| v_cadastros_depois\);/);
  assert.match(travas, /erp_matriculas_repetidas\(v_payload \|\| v_cadastros_depois\)\s*> public\.erp_matriculas_repetidas\(v_original \|\| v_cadastros_antes\)/);
  assert.match(travas, /old\.payload \|\| public\.erp_listas_separadas\(old\.organization_id, old\.payload, array\['funcionarios'\]\)/);
  assert.match(travas, /revoke all on function public\.erp_listas_separadas\(text, jsonb, text\[\]\) from public, anon, authenticated;/);
});

test('a captura de antes vem antes de qualquer mudança em erp_registros', () => {
  const antes = travas.indexOf('v_cadastros_antes := public.erp_listas_separadas');
  const primeiraMudanca = travas.indexOf('delete from public.erp_registros registro');
  assert.ok(antes > 0 && primeiraMudanca > antes);
});

test('travas de cadastro protegem equipamentos e funcionários', () => {
  assert.match(travas, /'equipamentos', 'funcionarios'/);
});

test('cadastros em linhas: backup antes, sem apagar nada', () => {
  const backup = cadastros.indexOf('create table if not exists public.erp_backup_cadastros_20261203');
  const mover = cadastros.indexOf("update public.erp_snapshots set payload = payload where payload ?| array['equipamentos', 'funcionarios'];");
  assert.ok(backup > 0 && mover > backup);
  assert.match(cadastros, /revoke all on public\.erp_backup_cadastros_20261203 from anon, authenticated;/);
  assert.doesNotMatch(cadastros, /\b(drop table|truncate|delete from)\b/i);
  assert.match(cadastros, /'ordensServico',\s*'equipamentos', 'funcionarios'\]::text\[\]/);
});
