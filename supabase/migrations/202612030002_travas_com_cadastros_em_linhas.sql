-- Fase 1 da auditoria de 03/12/2026: preparar as travas para cadastros com
-- linha própria.
--
-- Hoje as travas de perfil (erp_recusar_por_perfil), de "apagar de vez"
-- (erp_recusar_apagar_so_dev) e de matrícula repetida
-- (erp_recusar_colaborador_repetido) comparam só o bloco único. Se um cadastro
-- sair do bloco para erp_registros, o envio em partes
-- (apply_erp_snapshot_changes) deixaria de passar por elas.
--
-- Esta migração faz as travas enxergarem também as listas que moram em
-- erp_registros. Enquanto nenhum cadastro estiver separado, nada muda: a
-- função nova devolve '{}' e as comparações ficam iguais às de antes.

-- Coleções protegidas por alguma trava (mesmas listas de
-- erp_recusar_por_perfil e erp_recusar_apagar_so_dev).
create or replace function public.erp_colecoes_com_trava()
returns text[]
language sql
immutable
set search_path = public
as $$
  select array['planejamentoItens', 'naoConformidades', 'medicoes', 'documentos', 'lancamentosCusto', 'orcamentoItens', 'frentesServico',
    'empresas', 'obras', 'equipamentos', 'funcionarios', 'motoristasOperacionais', 'comboios', 'canteiros', 'combustiveis', 'lubrificantes',
    'etapas', 'materiaisCadastro', 'cargos', 'solicitacoes', 'producaoRegistros', 'servicosObra', 'gruposEquipe']::text[];
$$;

-- Listas das coleções pedidas que moram em erp_registros (e não estão no
-- bloco recebido), no mesmo formato do bloco.
create or replace function public.erp_listas_separadas(p_organization_id text, p_payload jsonb, p_colecoes text[])
returns jsonb
language sql
stable
set search_path = public
as $$
  select coalesce(jsonb_object_agg(lista.colecao, lista.registros), '{}'::jsonb)
  from (
    select registro.colecao, jsonb_agg(registro.registro order by registro.ordem, registro.id) as registros
    from public.erp_registros registro
    where registro.organization_id = p_organization_id
      and registro.colecao = any(p_colecoes)
      and registro.colecao = any(public.erp_colecoes_separadas())
      and not coalesce(p_payload ? registro.colecao, false)
    group by registro.colecao
  ) lista;
$$;
revoke all on function public.erp_listas_separadas(text, jsonb, text[]) from public, anon, authenticated;
revoke all on function public.erp_colecoes_com_trava() from public, anon, authenticated;

-- Envio em partes: as travas comparam o bloco junto com as listas separadas.
create or replace function public.apply_erp_snapshot_changes(p_organization_id text, p_changes jsonb)
returns table(published_at timestamp with time zone, snapshot_version uuid, total_records integer, previous_updated_at timestamp with time zone)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payload jsonb;
  v_original jsonb;
  v_previous timestamptz;
  v_contagem integer;
  v_tabela text;
  v_mudanca jsonb;
  v_upsert jsonb;
  v_saidas text[];
  v_com_saida text[] := array[]::text[];
  v_lista jsonb;
  v_atual jsonb;
  v_novas jsonb := '{}'::jsonb;
  v_ativas jsonb;
  v_so_novos boolean;
  v_separadas text[] := public.erp_colecoes_separadas();
  v_cadastros_antes jsonb;
  v_cadastros_depois jsonb;
  v_antes integer;
  v_depois integer;
  v_sumidos integer;
  v_inseridos integer;
  v_menor bigint;
  v_diferenca integer := 0;
  v_record_count integer;
  v_version uuid := gen_random_uuid();
  v_now timestamptz := clock_timestamp();
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if not exists (
    select 1 from public.organization_members member
    where member.organization_id = p_organization_id
      and member.user_id = auth.uid()
      and member.role in ('admin', 'editor')
  ) then
    raise exception 'ORGANIZATION_WRITE_DENIED';
  end if;

  if jsonb_typeof(p_changes) <> 'object' then
    raise exception 'INVALID_SNAPSHOT_CHANGES';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_organization_id, 0));

  select snapshot.payload, snapshot.updated_at, snapshot.record_count
    into v_payload, v_previous, v_contagem
    from public.erp_snapshots snapshot
    where snapshot.organization_id = p_organization_id
    for update;

  if v_payload is null then
    raise exception 'CLOUD_SNAPSHOT_MISSING';
  end if;
  v_original := v_payload;
  -- Cadastros com linha própria, como estavam antes desta chamada: as travas
  -- de perfil, de "apagar de vez" e de matrícula comparam com eles.
  v_cadastros_antes := public.erp_listas_separadas(p_organization_id, v_original, public.erp_colecoes_com_trava());

  -- As marcas de exclusão entram primeiro: valem para os outros registros
  -- desta mesma chamada.
  for v_tabela, v_mudanca in
    select entry.key, entry.value from jsonb_each(p_changes) entry
    order by (entry.key = 'exclusoes') desc, entry.key
  loop
    v_upsert := case when jsonb_typeof(v_mudanca->'upsert') = 'array' then v_mudanca->'upsert' else '[]'::jsonb end;
    v_saidas := case
      when v_tabela in ('exclusoes', 'historyLogs', 'presencasLink') then array[]::text[]
      when jsonb_typeof(v_mudanca->'delete') = 'array' then array(select jsonb_array_elements_text(v_mudanca->'delete'))
      else array[]::text[]
    end;
    if cardinality(v_saidas) > 0 and not (v_tabela = any(v_separadas) and not (v_payload ? v_tabela)) then
      v_com_saida := v_com_saida || v_tabela;
    end if;

    -- Marcas ativas, uma vez só, já com as marcas que chegaram nesta chamada.
    if v_tabela <> 'exclusoes' and v_ativas is null then
      select coalesce(jsonb_object_agg(marcas.tabela || chr(31) || marcas.registro_id, true), '{}'::jsonb)
        into v_ativas
        from (
          select distinct on (marca->>'tabela', marca->>'registroId')
            marca->>'tabela' as tabela, marca->>'registroId' as registro_id, marca->>'restauradoEm' as restaurado
          from jsonb_array_elements(coalesce(v_novas->'exclusoes', v_payload->'exclusoes', '[]'::jsonb)) marca
          order by marca->>'tabela', marca->>'registroId', marca->>'excluidoEm' desc
        ) marcas
        where marcas.restaurado is null
          and marcas.tabela is not null
          and marcas.registro_id is not null;
    end if;

    -- Coleção que mora em erp_registros: grava só as linhas que mudaram.
    -- Mesmas regras do bloco, registro por registro.
    if v_tabela = any(v_separadas) and not (v_payload ? v_tabela) then
      select count(*) into v_antes
        from public.erp_registros where organization_id = p_organization_id and colecao = v_tabela;

      -- Registro com marca de exclusão ativa sai.
      delete from public.erp_registros registro
        where registro.organization_id = p_organization_id and registro.colecao = v_tabela
          and v_ativas ? (v_tabela || chr(31) || registro.id);

      -- Saída pelo id; conta as que não têm marca nem estão arquivadas (A14).
      with sairam as (
        delete from public.erp_registros registro
          where registro.organization_id = p_organization_id and registro.colecao = v_tabela
            and registro.id = any(v_saidas)
          returning registro.id
      ),
      arquivados as (
        select item->>'id' as id
        from jsonb_array_elements(case when jsonb_typeof(v_payload->'periodosArquivados') = 'array' then v_payload->'periodosArquivados' else '[]'::jsonb end) periodo,
          jsonb_array_elements(case when jsonb_typeof(periodo->'dados'->v_tabela) = 'array' then periodo->'dados'->v_tabela else '[]'::jsonb end) item
      )
      select count(*) into v_sumidos
        from sairam where not exists (select 1 from arquivados where arquivados.id = sairam.id);

      -- Novos entram na frente, na ordem em que chegaram; o mais novo vence.
      select coalesce(min(ordem), 1) into v_menor
        from public.erp_registros where organization_id = p_organization_id and colecao = v_tabela;
      with chegando as (
        select distinct on (item->>'id') item, ordem
        from jsonb_array_elements(v_upsert) with ordinality as linha(item, ordem)
        where jsonb_typeof(item) = 'object'
          and coalesce(item->>'id', '') <> ''
          and not (v_ativas ? (v_tabela || chr(31) || (item->>'id')))
          and not (item->>'id' = any(v_saidas))
        order by item->>'id', ordem desc
      ),
      gravados as (
        insert into public.erp_registros as atual (organization_id, colecao, id, registro, ordem, atualizado_por)
        select p_organization_id, v_tabela, chegando.item->>'id', chegando.item,
          v_menor - jsonb_array_length(v_upsert) - 1 + chegando.ordem, auth.uid()
        from chegando
        on conflict (organization_id, colecao, id) do update set
          registro = excluded.registro,
          atualizado_em = clock_timestamp(),
          atualizado_por = excluded.atualizado_por
        where atual.registro is distinct from excluded.registro
          and not coalesce(public.erp_registro_momento(atual.registro) > public.erp_registro_momento(excluded.registro), false)
        returning (xmax = 0) as inserido
      )
      select count(*) filter (where inserido) into v_inseridos from gravados;

      select count(*) into v_depois
        from public.erp_registros where organization_id = p_organization_id and colecao = v_tabela;
      if v_sumidos > 0 and (
        v_depois = 0
        or (least(v_sumidos, v_antes - v_depois) >= 20 and least(v_sumidos, v_antes - v_depois) >= v_antes * 0.2)
      ) then
        raise exception 'CLOUD_SHRINK_REFUSED'
          using detail = format('%s: %s de %s sem marca de exclusão', v_tabela, v_sumidos, v_antes);
      end if;

      v_diferenca := v_diferenca + v_depois - v_antes;
      continue;
    end if;

    v_atual := case when jsonb_typeof(v_payload->v_tabela) = 'array' then v_payload->v_tabela else '[]'::jsonb end;

    -- Caminho curto, só para marcas de exclusão novas: entram na frente da
    -- lista sem desmontar as outras 6 mil. Nas demais tabelas o caminho
    -- completo tira os registros que ganharam marca (em 202611150002 o caminho
    -- curto valia para todas e deixava esses registros no bloco até a próxima
    -- edição da tabela; o app já os escondia ao baixar).
    if v_tabela = 'exclusoes' and cardinality(v_saidas) = 0 then
      select coalesce(jsonb_agg(item order by ordem), '[]'::jsonb),
             coalesce(bool_and(not (v_atual @> jsonb_build_array(jsonb_build_object('id', item->>'id')))), true)
        into v_lista, v_so_novos
        from jsonb_array_elements(v_upsert) with ordinality as linha(item, ordem)
        where jsonb_typeof(item) = 'object'
          and coalesce(item->>'id', '') <> ''
          and (v_tabela = 'exclusoes' or not (v_ativas ? (v_tabela || chr(31) || (item->>'id'))));
      if v_so_novos then
        v_lista := v_lista || v_atual;
        v_diferenca := v_diferenca + jsonb_array_length(v_lista) - jsonb_array_length(v_atual);
        v_novas := v_novas || jsonb_build_object(v_tabela, v_lista);
        continue;
      end if;
    end if;

    with existentes as (
      select item, ordem
      from jsonb_array_elements(v_atual) with ordinality as linha(item, ordem)
    ),
    chegando as (
      select item
      from jsonb_array_elements(v_upsert) item
      where jsonb_typeof(item) = 'object'
        and coalesce(item->>'id', '') <> ''
        and (v_tabela = 'exclusoes' or not (v_ativas ? (v_tabela || chr(31) || (item->>'id'))))
    ),
    mantidos as (
      select
        case
          when novo.item is not null
            and not coalesce(public.erp_registro_momento(atual.item) > public.erp_registro_momento(novo.item), false)
          then novo.item
          else atual.item
        end as item,
        atual.ordem
      from existentes atual
      left join chegando novo on novo.item->>'id' = atual.item->>'id'
      where not coalesce(atual.item->>'id' = any(v_saidas), false)
        and (v_tabela = 'exclusoes' or atual.item->>'id' is null
          or not (v_ativas ? (v_tabela || chr(31) || (atual.item->>'id'))))
    ),
    novos as (
      select chegando.item
      from chegando
      where not exists (select 1 from existentes where existentes.item->>'id' = chegando.item->>'id')
    )
    select coalesce(jsonb_agg(resultado.item order by resultado.grupo, resultado.ordem), '[]'::jsonb)
      into v_lista
      from (
        select item, 0 as grupo, 0::bigint as ordem from novos
        union all
        select item, 1, ordem from mantidos
      ) resultado;

    v_diferenca := v_diferenca + jsonb_array_length(v_lista) - jsonb_array_length(v_atual);
    v_novas := v_novas || jsonb_build_object(v_tabela, v_lista);
  end loop;

  -- O bloco de 15 MB é refeito uma vez só, com todas as tabelas novas.
  v_payload := v_payload || v_novas;

  -- Saída pelo id sem marca, em quantidade, não entra (A14). O que sai por
  -- marca de exclusão continua passando.
  if cardinality(v_com_saida) > 0 then
    perform public.erp_recusar_encolhimento(v_original, v_payload, v_com_saida);
  end if;

  v_cadastros_depois := public.erp_listas_separadas(p_organization_id, v_payload, public.erp_colecoes_com_trava());
  perform public.erp_recusar_por_perfil(p_organization_id, v_original || v_cadastros_antes, v_payload || v_cadastros_depois);
  if public.erp_matriculas_repetidas(v_payload || v_cadastros_depois)
     > public.erp_matriculas_repetidas(v_original || v_cadastros_antes) then
    raise exception 'COLABORADOR_REPETIDO: já existe um colaborador com esta matrícula.';
  end if;

  -- Contagem pela diferença; só conta tudo se a contagem guardada faltar.
  if v_contagem is null then
    select coalesce(sum(jsonb_array_length(entry.value)), 0)::integer
      into v_record_count
      from jsonb_each(v_payload) entry
      where jsonb_typeof(entry.value) = 'array';
  else
    v_record_count := v_contagem + v_diferenca;
  end if;

  -- Só coleção separada mudou: o bloco não é regravado, só a versão.
  if v_novas = '{}'::jsonb then
    update public.erp_snapshots set
      version = v_version,
      updated_at = v_now,
      updated_by = auth.uid(),
      record_count = v_record_count
    where organization_id = p_organization_id;
  else
    update public.erp_snapshots set
      version = v_version,
      updated_at = v_now,
      updated_by = auth.uid(),
      record_count = v_record_count,
      payload = v_payload
    where organization_id = p_organization_id;
  end if;

  return query select v_now, v_version, v_record_count, v_previous;
end;
$$;
alter function public.apply_erp_snapshot_changes(text, jsonb) set lock_timeout = '5s';
alter function public.apply_erp_snapshot_changes(text, jsonb) set work_mem = '32MB';

-- Envio inteiro: a contagem de matrículas de antes inclui os funcionários que
-- já moram em erp_registros (o bloco antigo não os tem mais).
create or replace function public.erp_recusar_colaborador_repetido()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_antes integer := 0;
begin
  if not (new.payload ? 'funcionarios') then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    v_antes := public.erp_matriculas_repetidas(
      old.payload || public.erp_listas_separadas(old.organization_id, old.payload, array['funcionarios']));
  end if;
  if public.erp_matriculas_repetidas(new.payload) > v_antes then
    raise exception 'COLABORADOR_REPETIDO: já existe um colaborador com esta matrícula.';
  end if;
  return new;
end;
$$;

-- Voltar atrás: reaplicar apply_erp_snapshot_changes e
-- erp_recusar_colaborador_repetido de 202611150003 e 202611230002 e apagar
-- erp_listas_separadas e erp_colecoes_com_trava (sem cadastro separado, o
-- comportamento é o mesmo).
