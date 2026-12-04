-- Fase 2 da auditoria de 03/12/2026 (aprovada pelo Deivid no mesmo dia):
-- trava de acesso no banco, primeiro só registrando.
--
-- Até aqui as regras por pessoa do painel Dev (erp_access_rules) só
-- escondiam botões na tela, e o banco só travava o operador. Agora toda
-- gravação (envio em partes e envio inteiro) confere, lista por lista, se a
-- pessoa pode lançar/editar ou excluir em alguma aba que grava naquela lista:
-- vale a regra da pessoa no painel Dev; sem regra, o padrão do perfil.
--
-- Modo "registrar": nada é recusado. O que seria recusado vai para
-- erp_acesso_fora_da_regra, para conferir por 1 ou 2 dias antes de passar
-- para "recusar" (erp_trava_de_acesso_modo). Qualquer erro dentro da
-- conferência é engolido nesse modo: a trava nova nunca derruba um salvamento.
--
-- Perfis (app_metadata.role, que só o sistema muda):
--   admin; engenheiro (e gestor, o nome antigo); encarregado;
--   apontador (e operador, o nome antigo dos 3 logins de campo);
--   operador_maquina (operador de máquina); leitura (só vê).
-- O administrador e o dono do sistema (erp_is_dev) não passam pela conferência.

-- Versões de teste destas funções, com outra assinatura (aplicadas no mesmo dia
-- antes desta forma final e nunca chamadas por nada).
drop function if exists public.erp_conferir_acesso(text, jsonb, jsonb, text[], jsonb);
drop function if exists public.erp_mudancas_por_tabela(jsonb, jsonb, text[]);

create table if not exists public.erp_acesso_fora_da_regra (
  id bigserial primary key,
  organization_id text not null,
  user_id uuid,
  perfil text,
  colecao text not null,
  acao text not null,
  quantidade integer not null,
  abas text[],
  modo text not null,
  criado_em timestamptz not null default clock_timestamp()
);
alter table public.erp_acesso_fora_da_regra enable row level security;
revoke all on public.erp_acesso_fora_da_regra from anon, authenticated;
create index if not exists erp_acesso_fora_da_regra_criado_em on public.erp_acesso_fora_da_regra (criado_em desc);

-- 'registrar' (só anota) ou 'recusar' (barra a gravação).
create or replace function public.erp_trava_de_acesso_modo()
returns text
language sql
immutable
set search_path = public
as $$
  select 'registrar'::text;
$$;

-- Abas que gravam em cada lista. Lista fora daqui não é conferida.
create or replace function public.erp_abas_da_colecao(p_colecao text)
returns text[]
language sql
immutable
set search_path = public
as $$
  select case p_colecao
    when 'abastecimentos' then array['lancamentos', 'controle-equipamentos']
    when 'comboios' then array['cadastros', 'lancamentos']
    when 'combustiveis' then array['cadastros', 'lancamentos']
    when 'lubrificantes' then array['cadastros', 'lancamentos']
    when 'lubrificacoes' then array['lancamentos', 'manutencao', 'controle-equipamentos']
    when 'controleEquipamentosDiario' then array['controle-equipamentos']
    when 'ordensServico' then array['manutencao', 'controle-equipamentos']
    when 'equipamentos' then array['cadastros', 'controle-equipamentos', 'manutencao']
    when 'vinculosOperadorEquipamento' then array['controle-equipamentos', 'cadastros']
    when 'canteiros' then array['cadastros', 'controle-equipamentos']
    when 'empresas' then array['cadastros']
    when 'obras' then array['cadastros']
    when 'etapas' then array['cadastros']
    when 'servicosObra' then array['cadastros']
    when 'frentesServico' then array['cadastros']
    when 'motoristasOperacionais' then array['cadastros']
    when 'cargos' then array['cadastros']
    when 'materiaisCadastro' then array['cadastros']
    when 'funcionarios' then array['cadastros', 'presenca']
    when 'gruposEquipe' then array['cadastros', 'presenca']
    when 'presencasLink' then array['presenca']
    when 'listasPresenca' then array['presenca']
    when 'historicoPresencas' then array['presenca']
    when 'solicitacoes' then array['solicitacoes']
    when 'pessoasSuprimentos' then array['dev']
    when 'estacaCravacoes' then array['estacas']
    when 'estacaLotes' then array['estacas']
    when 'planejamentoItens' then array['programacao']
    when 'producaoRegistros' then array['programacao']
    when 'diariosObra' then array['pluviometro']
  end::text[];
$$;

-- Perfil de acesso de quem está gravando (null = sem login: não confere).
create or replace function public.erp_perfil_de_acesso(p_organization_id text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when member.role = 'admin' then 'admin'
    when member.role = 'editor' then case coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
      when 'encarregado' then 'encarregado'
      when 'apontador' then 'apontador'
      when 'operador' then 'apontador'
      when 'operador_maquina' then 'operador_maquina'
      else 'engenheiro'
    end
    else 'leitura'
  end
  from public.organization_members member
  where member.organization_id = p_organization_id and member.user_id = auth.uid();
$$;

-- Padrão do perfil em cada aba (tabela aprovada em 03/12/2026).
-- ver, editar (lançar e editar), aprovar, excluir. Excluir é só do admin.
create or replace function public.erp_acoes_padrao(p_perfil text, p_aba text)
returns text[]
language sql
immutable
set search_path = public
as $$
  select case
    when p_perfil = 'admin' then array['ver', 'editar', 'aprovar', 'excluir']
    when p_aba = 'dev' then array[]::text[]
    when p_aba = 'dashboard' or p_perfil = 'leitura' then array['ver']
    when p_perfil = 'engenheiro' then case p_aba
      when 'cadastros' then array['ver', 'editar']
      else array['ver', 'editar', 'aprovar'] end
    when p_perfil = 'encarregado' then case p_aba
      when 'presenca' then array['ver', 'editar', 'aprovar']
      when 'cadastros' then array['ver']
      else array['ver', 'editar'] end
    when p_perfil = 'apontador' then case p_aba
      when 'pluviometro' then array['ver', 'editar']
      when 'estacas' then array['ver', 'editar']
      when 'controle-equipamentos' then array['ver', 'editar']
      when 'lancamentos' then array['ver', 'editar']
      when 'presenca' then array['ver', 'editar']
      else array['ver'] end
    when p_perfil = 'operador_maquina' then case p_aba
      when 'controle-equipamentos' then array['ver', 'editar']
      when 'lancamentos' then array['ver', 'editar']
      when 'pluviometro' then array['ver']
      when 'programacao' then array['ver']
      when 'manutencao' then array['ver']
      else array[]::text[] end
    else array[]::text[]
  end::text[];
$$;

-- O que vale para a pessoa na aba: a regra do painel Dev, ou o padrão.
create or replace function public.erp_acoes_da_pessoa(p_organization_id text, p_user_id uuid, p_perfil text, p_aba text)
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select regra.actions from public.erp_access_rules regra
      where regra.organization_id = p_organization_id and regra.user_id = p_user_id and regra.tab = p_aba),
    public.erp_acoes_padrao(p_perfil, p_aba));
$$;

-- Diferença entre dois blocos, por lista: {"lista": {"editar": n, "excluir": n}}.
-- editar = registro novo ou alterado; excluir = registro que saiu ou marca de
-- exclusão nova ou alterada (contada na lista que a marca aponta).
-- Usada no envio inteiro (raro). O envio em partes usa erp_mudancas_pedidas,
-- que olha só o que chegou e é bem mais leve.
create or replace function public.erp_mudancas_por_tabela(p_antes jsonb, p_depois jsonb)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_tabela text;
  v_a jsonb;
  v_d jsonb;
  v_editar integer;
  v_excluir integer;
  v_resultado jsonb := '{}'::jsonb;
  v_marca record;
  v_marcadas jsonb;
begin
  -- Registro que sai por marca de exclusão não conta de novo: quem conta é a
  -- marca (lá embaixo), e marca antiga de outra pessoa não pesa para quem salva.
  select coalesce(jsonb_object_agg(marca ->> 'tabela' || chr(31) || (marca ->> 'registroId'), true), '{}'::jsonb)
    into v_marcadas
    from jsonb_array_elements(case when jsonb_typeof(p_depois -> 'exclusoes') = 'array' then p_depois -> 'exclusoes' else '[]'::jsonb end) marca
    where marca ->> 'restauradoEm' is null and marca ->> 'tabela' is not null and marca ->> 'registroId' is not null;

  for v_tabela in
    select distinct chave from (
      select jsonb_object_keys(coalesce(p_antes, '{}'::jsonb)) as chave
      union select jsonb_object_keys(coalesce(p_depois, '{}'::jsonb))
    ) chaves
  loop
    v_a := case when jsonb_typeof(p_antes -> v_tabela) = 'array' then p_antes -> v_tabela else '[]'::jsonb end;
    v_d := case when jsonb_typeof(p_depois -> v_tabela) = 'array' then p_depois -> v_tabela else '[]'::jsonb end;
    continue when v_a = v_d;

    if v_tabela = 'exclusoes' then
      for v_marca in
        with antes as (
          select item ->> 'id' as id, item from jsonb_array_elements(v_a) item
        ),
        depois as (
          select item ->> 'id' as id, item from jsonb_array_elements(v_d) item
          where coalesce(item ->> 'tabela', '') <> ''
        )
        select depois.item ->> 'tabela' as tabela, count(*)::integer as n
        from depois left join antes on antes.id = depois.id
        where antes.item is distinct from depois.item
        group by 1
      loop
        v_resultado := jsonb_set(v_resultado, array[v_marca.tabela],
          coalesce(v_resultado -> v_marca.tabela, '{}'::jsonb)
          || jsonb_build_object('excluir', coalesce((v_resultado -> v_marca.tabela ->> 'excluir')::integer, 0) + v_marca.n));
      end loop;
      continue;
    end if;

    with antes as (
      select item ->> 'id' as id, item from jsonb_array_elements(v_a) item where coalesce(item ->> 'id', '') <> ''
    ),
    depois as (
      select item ->> 'id' as id, item from jsonb_array_elements(v_d) item where coalesce(item ->> 'id', '') <> ''
    )
    select
      count(*) filter (where depois.id is not null and (antes.id is null or antes.item <> depois.item))::integer,
      count(*) filter (where depois.id is null and not (v_marcadas ? (v_tabela || chr(31) || antes.id)))::integer
      into v_editar, v_excluir
      from antes full join depois on antes.id = depois.id;

    if v_editar > 0 or v_excluir > 0 then
      v_resultado := jsonb_set(v_resultado, array[v_tabela],
        coalesce(v_resultado -> v_tabela, '{}'::jsonb)
        || jsonb_build_object('editar', v_editar)
        || jsonb_build_object('excluir', coalesce((v_resultado -> v_tabela ->> 'excluir')::integer, 0) + v_excluir));
    end if;
  end loop;
  return v_resultado;
end;
$$;

-- Envio em partes: o que chegou e é diferente do que já existe, lista por
-- lista. editar = registro que chegou e não está igual no bloco; excluir =
-- saída pelo id de registro que existe (sem marca) ou marca de exclusão nova.
-- A comparação "está igual" usa @> (o que chegou cabe no que existe): tirar
-- um campo de um registro não conta como edição. Isso só deixa passar a
-- remoção de um campo, nunca um valor trocado.
create or replace function public.erp_mudancas_pedidas(p_antes jsonb, p_changes jsonb)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_tabela text;
  v_mudanca jsonb;
  v_lista jsonb;
  v_marcas jsonb;
  v_editar integer;
  v_excluir integer;
  v_resultado jsonb := '{}'::jsonb;
  v_marca record;
begin
  v_marcas := case when jsonb_typeof(p_antes -> 'exclusoes') = 'array' then p_antes -> 'exclusoes' else '[]'::jsonb end;
  for v_tabela, v_mudanca in select entry.key, entry.value from jsonb_each(p_changes) entry
  loop
    if v_tabela = 'exclusoes' then
      for v_marca in
        select item ->> 'tabela' as tabela, count(*)::integer as n
        from jsonb_array_elements(case when jsonb_typeof(v_mudanca -> 'upsert') = 'array' then v_mudanca -> 'upsert' else '[]'::jsonb end) item
        where jsonb_typeof(item) = 'object' and coalesce(item ->> 'tabela', '') <> ''
          and not (v_marcas @> jsonb_build_array(item))
        group by 1
      loop
        v_resultado := jsonb_set(v_resultado, array[v_marca.tabela],
          coalesce(v_resultado -> v_marca.tabela, '{}'::jsonb)
          || jsonb_build_object('excluir', coalesce((v_resultado -> v_marca.tabela ->> 'excluir')::integer, 0) + v_marca.n));
      end loop;
      continue;
    end if;
    -- Lista que mora em erp_registros (fora do bloco): erp_mudancas_separadas.
    continue when v_tabela = any(public.erp_colecoes_separadas()) and not coalesce(p_antes ? v_tabela, false);

    v_lista := case when jsonb_typeof(p_antes -> v_tabela) = 'array' then p_antes -> v_tabela else '[]'::jsonb end;
    select count(*)::integer into v_editar
      from jsonb_array_elements(case when jsonb_typeof(v_mudanca -> 'upsert') = 'array' then v_mudanca -> 'upsert' else '[]'::jsonb end) item
      where jsonb_typeof(item) = 'object' and coalesce(item ->> 'id', '') <> ''
        and not (v_lista @> jsonb_build_array(item));
    select count(*)::integer into v_excluir
      from jsonb_array_elements_text(case when jsonb_typeof(v_mudanca -> 'delete') = 'array' then v_mudanca -> 'delete' else '[]'::jsonb end) saida(id)
      where v_lista @> jsonb_build_array(jsonb_build_object('id', saida.id))
        and not (v_marcas @> jsonb_build_array(jsonb_build_object('tabela', v_tabela, 'registroId', saida.id)));

    if v_editar > 0 or v_excluir > 0 then
      v_resultado := jsonb_set(v_resultado, array[v_tabela],
        coalesce(v_resultado -> v_tabela, '{}'::jsonb)
        || jsonb_build_object('editar', v_editar)
        || jsonb_build_object('excluir', coalesce((v_resultado -> v_tabela ->> 'excluir')::integer, 0) + v_excluir));
    end if;
  end loop;
  return v_resultado;
end;
$$;

-- Envio em partes: o que vai mudar nas listas que moram em erp_registros (e
-- não entram na comparação dos blocos). Chamada antes de gravar.
create or replace function public.erp_mudancas_separadas(p_organization_id text, p_changes jsonb, p_payload jsonb)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_tabela text;
  v_mudanca jsonb;
  v_editar integer;
  v_excluir integer;
  v_resultado jsonb := '{}'::jsonb;
begin
  for v_tabela, v_mudanca in select entry.key, entry.value from jsonb_each(p_changes) entry
  loop
    continue when not (v_tabela = any(public.erp_colecoes_separadas()))
      or v_tabela = any(public.erp_colecoes_com_trava())
      or coalesce(p_payload ? v_tabela, false)
      or public.erp_abas_da_colecao(v_tabela) is null;

    select count(*)::integer into v_editar
      from jsonb_array_elements(case when jsonb_typeof(v_mudanca -> 'upsert') = 'array' then v_mudanca -> 'upsert' else '[]'::jsonb end) item
      where jsonb_typeof(item) = 'object' and coalesce(item ->> 'id', '') <> ''
        and not exists (select 1 from public.erp_registros registro
          where registro.organization_id = p_organization_id and registro.colecao = v_tabela
            and registro.id = item ->> 'id' and registro.registro = item);

    select count(*)::integer into v_excluir
      from public.erp_registros registro
      where registro.organization_id = p_organization_id and registro.colecao = v_tabela
        and jsonb_typeof(v_mudanca -> 'delete') = 'array'
        and registro.id in (select jsonb_array_elements_text(v_mudanca -> 'delete'));

    if v_editar > 0 or v_excluir > 0 then
      v_resultado := v_resultado || jsonb_build_object(v_tabela, jsonb_build_object('editar', v_editar, 'excluir', v_excluir));
    end if;
  end loop;
  return v_resultado;
exception when others then
  return '{}'::jsonb;
end;
$$;

-- A conferência: compara antes e depois, olha perfil e regras e anota (ou
-- recusa, no modo "recusar") o que a pessoa não pode fazer.
create or replace function public.erp_conferir_acesso(
  p_organization_id text, p_antes jsonb, p_depois jsonb, p_changes jsonb, p_extra jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_modo text := public.erp_trava_de_acesso_modo();
  v_uid uuid := auth.uid();
  v_perfil text;
  v_mudancas jsonb;
  v_tabela text;
  v_contas jsonb;
  v_acao text;
  v_abas text[];
  v_fora text := '';
begin
  if v_uid is null then
    return;
  end if;
  begin
    v_perfil := public.erp_perfil_de_acesso(p_organization_id);
    if v_perfil is null or v_perfil = 'admin' or public.erp_is_dev(p_organization_id, v_uid) then
      return;
    end if;

    v_mudancas := case
      when p_changes is null then public.erp_mudancas_por_tabela(p_antes, p_depois)
      else public.erp_mudancas_pedidas(p_antes, p_changes)
    end || coalesce(p_extra, '{}'::jsonb);
    for v_tabela, v_contas in select entry.key, entry.value from jsonb_each(v_mudancas) entry
    loop
      v_abas := public.erp_abas_da_colecao(v_tabela);
      continue when v_abas is null;
      foreach v_acao in array array['editar', 'excluir']
      loop
        continue when coalesce((v_contas ->> v_acao)::integer, 0) = 0;
        continue when exists (select 1 from unnest(v_abas) aba
          where v_acao = any(public.erp_acoes_da_pessoa(p_organization_id, v_uid, v_perfil, aba)));
        insert into public.erp_acesso_fora_da_regra (organization_id, user_id, perfil, colecao, acao, quantidade, abas, modo)
          values (p_organization_id, v_uid, v_perfil, v_tabela, v_acao, (v_contas ->> v_acao)::integer, v_abas, v_modo);
        v_fora := v_fora || case when v_fora = '' then '' else ', ' end || v_acao || ' em ' || v_tabela;
      end loop;
    end loop;
  exception when others then
    if v_modo = 'recusar' then
      raise;
    end if;
    return;
  end;

  if v_modo = 'recusar' and v_fora <> '' then
    raise exception 'ACCESS_DENIED: seu perfil não permite %', v_fora;
  end if;
end;
$$;

revoke all on function public.erp_trava_de_acesso_modo() from public, anon, authenticated;
revoke all on function public.erp_abas_da_colecao(text) from public, anon, authenticated;
revoke all on function public.erp_perfil_de_acesso(text) from public, anon, authenticated;
revoke all on function public.erp_acoes_padrao(text, text) from public, anon, authenticated;
revoke all on function public.erp_acoes_da_pessoa(text, uuid, text, text) from public, anon, authenticated;
revoke all on function public.erp_mudancas_por_tabela(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.erp_mudancas_pedidas(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.erp_mudancas_separadas(text, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.erp_conferir_acesso(text, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;

-- Envio em partes: mesma função de 202612030002, com a conferência de acesso.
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
  v_separadas_mudadas jsonb;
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
  -- Trava de acesso (Fase 2): o que vai mudar nas listas com linha própria.
  v_separadas_mudadas := public.erp_mudancas_separadas(p_organization_id, p_changes, v_original);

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
  perform public.erp_conferir_acesso(p_organization_id, v_original || v_cadastros_antes, null, p_changes, v_separadas_mudadas);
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

-- Envio inteiro: a mesma conferência, comparando o bloco montado inteiro.
create or replace function public.publish_erp_snapshot(p_organization_id text, p_known_updated_at timestamp with time zone, p_payload jsonb)
returns table(published_at timestamp with time zone, snapshot_version uuid, total_records integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_updated_at timestamptz;
  v_current_payload jsonb;
  v_record_count integer;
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

  if jsonb_typeof(p_payload) <> 'object' then
    raise exception 'INVALID_SNAPSHOT_PAYLOAD';
  end if;

  -- Serializa publicações da mesma organização, inclusive o primeiro insert.
  perform pg_advisory_xact_lock(hashtextextended(p_organization_id, 0));

  select snapshot.updated_at, public.erp_montar_bloco(snapshot.organization_id, snapshot.payload)
    into v_current_updated_at, v_current_payload
    from public.erp_snapshots snapshot
    where snapshot.organization_id = p_organization_id
    for update;

  if v_current_updated_at is not null
     and (p_known_updated_at is null or v_current_updated_at <> p_known_updated_at) then
    raise exception 'CLOUD_VERSION_CONFLICT';
  end if;

  perform public.erp_recusar_encolhimento(v_current_payload, p_payload);
  perform public.erp_recusar_por_perfil(p_organization_id, v_current_payload, p_payload);
  perform public.erp_conferir_acesso(p_organization_id, v_current_payload, p_payload, null, null);

  select coalesce(sum(jsonb_array_length(entry.value)), 0)::integer
    into v_record_count
    from jsonb_each(p_payload) entry
    where jsonb_typeof(entry.value) = 'array';

  insert into public.erp_snapshots (
    organization_id, version, updated_at, updated_by, record_count, payload
  ) values (
    p_organization_id, gen_random_uuid(), clock_timestamp(), auth.uid(), v_record_count, p_payload
  )
  on conflict (organization_id) do update set
    version = excluded.version,
    updated_at = excluded.updated_at,
    updated_by = excluded.updated_by,
    record_count = excluded.record_count,
    payload = excluded.payload
  returning erp_snapshots.updated_at, erp_snapshots.version, erp_snapshots.record_count
    into published_at, snapshot_version, total_records;

  return next;
end;
$$;
alter function public.publish_erp_snapshot(text, timestamp with time zone, jsonb) set lock_timeout = '5s';
alter function public.publish_erp_snapshot(text, timestamp with time zone, jsonb) set work_mem = '32MB';

-- Voltar atrás: reaplicar apply_erp_snapshot_changes de 202612030002 e
-- publish_erp_snapshot sem a linha "perform public.erp_conferir_acesso"; as
-- funções novas e a tabela erp_acesso_fora_da_regra podem ficar (sem uso) ou
-- ser apagadas. Para recusar de verdade: trocar o retorno de
-- erp_trava_de_acesso_modo() para 'recusar'.
