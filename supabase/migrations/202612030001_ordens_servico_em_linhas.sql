-- Fase 1 da auditoria de 03/12/2026 (aprovado pelo Deivid no mesmo dia).
--
-- As ordens de serviço da manutenção saem do bloco único e cada OS vira uma
-- linha em erp_registros, pelo mesmo caminho dos abastecimentos (migração
-- 202611150003). Toda troca ou exclusão de OS passa a guardar o valor anterior,
-- com data e autor, em erp_registros_historico.
--
-- Equipamentos e funcionários ficam no bloco por enquanto: as travas
-- erp_recusar_apagar_so_dev, erp_recusar_por_perfil e
-- erp_recusar_colaborador_repetido e o link público de presença
-- (api/_shared/cloud-snapshot.js) leem esses cadastros direto do bloco, e
-- precisam ser ajustados antes, numa entrega própria.
--
-- O histórico passa de 45 para 365 dias (decisão do Deivid).

-- 1. Cópia das OS antes da mudança.
create table if not exists public.erp_backup_ordens_servico_20261203 as
  select organization_id, payload -> 'ordensServico' as ordens_servico,
    record_count, updated_at, clock_timestamp() as copiado_em
  from public.erp_snapshots
  where payload ? 'ordensServico';
alter table public.erp_backup_ordens_servico_20261203 enable row level security;
revoke all on public.erp_backup_ordens_servico_20261203 from anon, authenticated;

-- 2. OS entra na lista das coleções com linha própria.
create or replace function public.erp_colecoes_separadas()
returns text[]
language sql
immutable
set search_path = public
as $$
  select array['abastecimentos', 'historyLogs', 'presencasLink', 'controleEquipamentosDiario', 'ordensServico']::text[];
$$;

-- 3. Histórico de alterações guardado por 365 dias.
create or replace function public.erp_guardar_registro_anterior()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and old.registro is not distinct from new.registro then
    return new;
  end if;
  insert into public.erp_registros_historico (organization_id, colecao, id, registro, operacao, trocado_por)
  values (old.organization_id, old.colecao, old.id, old.registro, case when tg_op = 'DELETE' then 'apagado' else 'alterado' end, auth.uid());
  -- Poda de vez em quando (cerca de 1 em 200 trocas): fica o que tem até 365 dias.
  if random() < 0.005 then
    delete from public.erp_registros_historico where trocado_em < clock_timestamp() - interval '365 days';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

-- 4. Separa agora (o gatilho erp_snapshots_zz_separa_colecoes faz a cópia).
set lock_timeout = '10s';
update public.erp_snapshots set payload = payload where payload ? 'ordensServico';
reset lock_timeout;

-- Voltar atrás (devolve as OS ao bloco):
--   create or replace function public.erp_colecoes_separadas() returns text[] language sql immutable set search_path = public as $$
--     select array['abastecimentos', 'historyLogs', 'presencasLink', 'controleEquipamentosDiario']::text[] $$;
--   update public.erp_snapshots set payload = payload || jsonb_build_object('ordensServico',
--     coalesce((select jsonb_agg(r.registro order by r.ordem, r.id) from public.erp_registros r
--               where r.organization_id = erp_snapshots.organization_id and r.colecao = 'ordensServico'), '[]'::jsonb));
--   delete from public.erp_registros where colecao = 'ordensServico';
