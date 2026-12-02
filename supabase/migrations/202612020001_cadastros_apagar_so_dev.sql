-- Migração 202612020001 (02/12/2026): exclusão de cadastros só pelo dono do sistema.
-- Antes, o administrador conseguia apagar ou tirar cadastros pelo servidor.
-- Esta função é a mesma de 18/11/2026, com a lista de tabelas ampliada.
-- Backup da versão anterior: auditoria/backup-banco/erp_recusar_apagar_so_dev_antes_02-12-2026.sql

CREATE OR REPLACE FUNCTION public.erp_recusar_apagar_so_dev(p_organization_id text, p_antes jsonb, p_depois jsonb)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_tabelas text[] := array['solicitacoes', 'producaoRegistros', 'empresas', 'funcionarios', 'equipamentos', 'obras', 'comboios', 'canteiros', 'combustiveis', 'lubrificantes', 'etapas', 'frentesServico', 'servicosObra', 'cargos', 'gruposEquipe', 'motoristasOperacionais'];
  v_tabela text;
  v_a jsonb;
  v_d jsonb;
  v_marcas_antes jsonb;
  v_marcas_depois jsonb;
  v_marca_nova boolean := false;
  v_saiu boolean := false;
begin
  -- Sem login (servidor com service_role) não passa por aqui.
  if auth.uid() is null then
    return;
  end if;
  if p_antes is null or jsonb_typeof(p_antes) <> 'object' or p_depois is null or jsonb_typeof(p_depois) <> 'object' then
    return;
  end if;

  v_marcas_antes := case when jsonb_typeof(p_antes -> 'exclusoes') = 'array' then p_antes -> 'exclusoes' else '[]'::jsonb end;
  v_marcas_depois := case when jsonb_typeof(p_depois -> 'exclusoes') = 'array' then p_depois -> 'exclusoes' else '[]'::jsonb end;

  if v_marcas_antes <> v_marcas_depois then
    select exists (
      select marca from jsonb_array_elements(v_marcas_depois) as depois(marca)
        where marca ->> 'tabela' = any(v_tabelas)
      except
      select marca from jsonb_array_elements(v_marcas_antes) as antes(marca)
        where marca ->> 'tabela' = any(v_tabelas)
    ) into v_marca_nova;
  end if;

  foreach v_tabela in array v_tabelas loop
    exit when v_marca_nova or v_saiu;
    v_a := case when jsonb_typeof(p_antes -> v_tabela) = 'array' then p_antes -> v_tabela else '[]'::jsonb end;
    v_d := case when jsonb_typeof(p_depois -> v_tabela) = 'array' then p_depois -> v_tabela else '[]'::jsonb end;
    continue when v_a = v_d;
    select exists (
      select 1 from (
        select item ->> 'id' as id from jsonb_array_elements(v_a) item where coalesce(item ->> 'id', '') <> ''
        except
        select item ->> 'id' from jsonb_array_elements(v_d) item
      ) saiu
      where not exists (
        select 1 from (
          select distinct on (marca ->> 'registroId') marca -> 'restauradoEm' as restaurado
          from jsonb_array_elements(v_marcas_antes) marca
          where marca ->> 'tabela' = v_tabela and marca ->> 'registroId' = saiu.id
          order by marca ->> 'registroId', marca ->> 'excluidoEm' collate "C" desc nulls last
        ) ultima
        where not coalesce(jsonb_typeof(restaurado) = 'string' and restaurado #>> '{}' <> '', false)
      )
    ) into v_saiu;
  end loop;

  if (v_marca_nova or v_saiu) and not public.erp_is_dev(p_organization_id, auth.uid()) then
    raise exception 'ROLE_WRITE_DENIED'
      using detail = 'apagado de vez: só o dono do sistema apaga solicitações, lançamentos de produção e cadastros';
  end if;
end;
$function$;
