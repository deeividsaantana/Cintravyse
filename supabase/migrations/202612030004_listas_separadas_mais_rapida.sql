-- 03/12/2026: erp_listas_separadas (202612030002) abria o bloco único
-- (576 KB) de novo a cada linha de erp_registros. Com equipamentos e
-- funcionários em linhas próprias (738 linhas), cada chamada levava 0,65 s, e o
-- envio em partes chama duas vezes. Agora o bloco é lido uma vez só: 0,04 s.
-- Mesmo resultado de antes.
create or replace function public.erp_listas_separadas(p_organization_id text, p_payload jsonb, p_colecoes text[])
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_colecoes text[];
begin
  -- O bloco (576 KB) é lido uma vez só, aqui; antes era aberto de novo a
  -- cada linha de erp_registros (0,65 s por chamada com 738 cadastros).
  select coalesce(array_agg(colecao), '{}'::text[]) into v_colecoes
    from unnest(p_colecoes) colecao
    where colecao = any(public.erp_colecoes_separadas())
      and not coalesce(p_payload ? colecao, false);
  if cardinality(v_colecoes) = 0 then
    return '{}'::jsonb;
  end if;
  return (
    select coalesce(jsonb_object_agg(lista.colecao, lista.registros), '{}'::jsonb)
    from (
      select registro.colecao, jsonb_agg(registro.registro order by registro.ordem, registro.id) as registros
      from public.erp_registros registro
      where registro.organization_id = p_organization_id
        and registro.colecao = any(v_colecoes)
      group by registro.colecao
    ) lista);
end;
$$;
revoke all on function public.erp_listas_separadas(text, jsonb, text[]) from public, anon, authenticated;

-- Voltar atrás: reaplicar erp_listas_separadas de 202612030002 (mais lenta,
-- mesmo resultado).
