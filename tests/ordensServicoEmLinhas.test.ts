import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Fase 1 (03/12/2026): OS da manutenção em linhas próprias, com histórico de 365 dias.
const migration = readFileSync(new URL('../supabase/migrations/202612030001_ordens_servico_em_linhas.sql', import.meta.url), 'utf8');
const comandos = migration.split('\n').filter(linha => !linha.trimStart().startsWith('--')).join('\n');

test('OS em linhas: backup antes de mover, fechado ao navegador', () => {
  const backup = comandos.indexOf('create table if not exists public.erp_backup_ordens_servico_20261203');
  const mover = comandos.indexOf("update public.erp_snapshots set payload = payload where payload ? 'ordensServico';");
  assert.ok(backup > 0 && mover > backup, 'o backup vem antes da mudança');
  assert.match(comandos, /alter table public\.erp_backup_ordens_servico_20261203 enable row level security;/);
  assert.match(comandos, /revoke all on public\.erp_backup_ordens_servico_20261203 from anon, authenticated;/);
  assert.doesNotMatch(comandos, /\b(drop table|truncate|delete from public\.erp_registros\b)/i);
});

test('OS em linhas: só a OS entra na lista; cadastros continuam no bloco', () => {
  assert.match(comandos, /array\['abastecimentos', 'historyLogs', 'presencasLink', 'controleEquipamentosDiario', 'ordensServico'\]::text\[\]/);
  // Travas de perfil, "apagar de vez" e o link de presença ainda leem estes do bloco.
  assert.doesNotMatch(comandos, /'(equipamentos|funcionarios)'/);
});

test('OS em linhas: histórico guardado por 365 dias', () => {
  assert.match(comandos, /interval '365 days'/);
  assert.doesNotMatch(comandos, /interval '45 days'/);
});
