-- Fase 1 da auditoria de 03/12/2026 (aprovado pelo Deivid no mesmo dia).
--
-- Equipamentos e funcionários saem do bloco único e cada um vira uma linha em
-- erp_registros, como as OS (202612030001). Toda alteração guarda o valor
-- anterior, com autor e data, por 365 dias.
--
-- Depende de:
--   202612030002: as travas de perfil, "apagar de vez" e matrícula repetida
--   enxergam as listas que moram em erp_registros;
--   api/_shared/cloud-snapshot.js lendo erp_registros (link de presença),
--   já publicado na Render antes desta migração.

-- 1. Cópia antes da mudança.
create table if not exists public.erp_backup_cadastros_20261203 as
  select organization_id,
    jsonb_build_object('equipamentos', payload -> 'equipamentos', 'funcionarios', payload -> 'funcionarios') as cadastros,
    record_count, updated_at, clock_timestamp() as copiado_em
  from public.erp_snapshots
  where payload ?| array['equipamentos', 'funcionarios'];
alter table public.erp_backup_cadastros_20261203 enable row level security;
revoke all on public.erp_backup_cadastros_20261203 from anon, authenticated;

-- 2. Entram na lista das coleções com linha própria.
create or replace function public.erp_colecoes_separadas()
returns text[]
language sql
immutable
set search_path = public
as $$
  select array['abastecimentos', 'historyLogs', 'presencasLink', 'controleEquipamentosDiario', 'ordensServico',
    'equipamentos', 'funcionarios']::text[];
$$;

-- 3. Separa agora (o gatilho erp_snapshots_zz_separa_colecoes faz a cópia).
set lock_timeout = '10s';
update public.erp_snapshots set payload = payload where payload ?| array['equipamentos', 'funcionarios'];
reset lock_timeout;

-- Voltar atrás (devolve os dois cadastros ao bloco):
--   create or replace function public.erp_colecoes_separadas() returns text[] language sql immutable set search_path = public as $$
--     select array['abastecimentos', 'historyLogs', 'presencasLink', 'controleEquipamentosDiario', 'ordensServico']::text[] $$;
--   update public.erp_snapshots set payload = payload || (
--     select jsonb_object_agg(c.colecao, coalesce((select jsonb_agg(r.registro order by r.ordem, r.id) from public.erp_registros r
--       where r.organization_id = erp_snapshots.organization_id and r.colecao = c.colecao), '[]'::jsonb))
--     from unnest(array['equipamentos', 'funcionarios']) as c(colecao));
--   delete from public.erp_registros where colecao in ('equipamentos', 'funcionarios');
