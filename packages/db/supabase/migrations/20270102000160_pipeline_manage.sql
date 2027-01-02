-- Managing custom pipelines and their stages (docs/77-crm-pipeline-plan «Custom pipelines and
-- deals»), pipeline.manage on an admin or sales base role; the list needs pipeline.read.
--   1. crm_pipelines_list(viewer): every live pipeline with its live stages (a pipeline with none
--      gives one row with null stage columns), in position order; open_deals only for
--      pipeline.manage, else null.
--   2. crm_pipeline_save(viewer, id, name) and crm_stage_save(viewer, pipeline, id, name): a new
--      row at the end (id null) or a new name. Answers the row id, null when refused or gone.
--   3. crm_pipeline_shift(viewer, id, step) and crm_stage_shift(viewer, id, step): one place up
--      (-1) or down (+1) among the live rows; the positions are written again 0, 1, 2 ...
--   4. crm_pipeline_archive(viewer, id, custom) and crm_stage_archive(viewer, id, custom):
--      'archived' | 'not_found' | 'forbidden' | 'pipeline_not_empty' (open deals in it) |
--      'stage_not_empty' (open deals in it) | 'pipeline_in_use' (custom is the source and this
--      would leave no usable pipeline: live with a live stage). `custom` comes from the API,
--      which reads the source setting; SQL reads no setting here.
-- Every change takes the advisory lock (851, 0) first, so two editors never interleave positions
-- or both archive the last usable pipeline. An archive locks its pipeline for update, or its
-- pipeline for share and then its stage for update; a deal write locks the pipeline and then the
-- stage for share (migration 150), in the same order, so neither slips past the other and they
-- never deadlock. Each write waits at most 3 s for a lock.
-- Every change writes an audit row (R-NFR-03): a rename with the old name before the new one, a
-- change of order ('reorder') with the live order before and after; a step past an edge, none.
-- Archiving keeps every row. Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_stage_archive(uuid, uuid, boolean),
--     public.crm_pipeline_archive(uuid, uuid, boolean), public.crm_stage_shift(uuid, uuid, int),
--     public.crm_pipeline_shift(uuid, uuid, int), public.crm_stage_save(uuid, uuid, uuid, text),
--     public.crm_pipeline_save(uuid, uuid, text), public.crm_pipelines_usable(uuid),
--     public.crm_pipelines_list(uuid);

set local lock_timeout = '5s';

create or replace function public.crm_pipelines_list(p_viewer uuid)
returns table (
  pipeline_id uuid, pipeline_name text, pipeline_position int, stage_id uuid, stage_name text,
  stage_position int, open_deals int
)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_manage boolean := public.crm_pipeline_viewer(p_viewer, 'pipeline.manage', false) is not null;
begin
  if public.crm_pipeline_viewer(p_viewer, 'pipeline.read', false) is null then
    return;
  end if;
  return query
  select p.id, p.name, p.position, s.id, s.name, s.position,
    case when v_manage and s.id is not null then (select count(*)::int from public.deals d
      where d.stage_id = s.id and d.archived_at is null) end
  from public.pipelines p
  left join public.pipeline_stages s on s.pipeline_id = p.id and s.archived_at is null
  where p.archived_at is null
  order by p.position, p.id, s.position, s.id;
end $$;

create or replace function public.crm_pipelines_usable(p_except uuid) returns int
  language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.pipelines p
  where p.archived_at is null and p.id is distinct from p_except
    and exists (select 1 from public.pipeline_stages s
      where s.pipeline_id = p.id and s.archived_at is null)
$$;

create or replace function public.crm_pipeline_save(p_viewer uuid, p_id uuid, p_name text)
returns uuid
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
declare
  v_id uuid;
  v_old text;
begin
  if public.crm_pipeline_viewer(p_viewer, 'pipeline.manage', false) is null then
    return null;
  end if;
  perform pg_advisory_xact_lock(851, 0);
  select p.name into v_old from public.pipelines p
    where p.id = p_id and p.archived_at is null for update;
  if p_id is null then
    insert into public.pipelines (name, position)
    select btrim(p_name), coalesce(max(p.position) + 1, 0) from public.pipelines p
    returning id into v_id;
  else
    update public.pipelines p set name = btrim(p_name)
      where p.id = p_id and p.archived_at is null returning p.id into v_id;
  end if;
  if v_id is not null then
    insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
    values (p_viewer, 'pipelines', v_id, case when p_id is null then 'create' else 'update' end,
      case when p_id is not null then jsonb_build_object('name', v_old) end,
      jsonb_build_object('name', btrim(p_name)));
  end if;
  return v_id;
end $$;

create or replace function public.crm_stage_save(
  p_viewer uuid, p_pipeline uuid, p_id uuid, p_name text
) returns uuid
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
declare
  v_id uuid;
  v_old text;
begin
  if public.crm_pipeline_viewer(p_viewer, 'pipeline.manage', false) is null then
    return null;
  end if;
  perform pg_advisory_xact_lock(851, 0);
  select s.name into v_old from public.pipeline_stages s
    where s.id = p_id and s.archived_at is null for update;
  if p_id is null then
    insert into public.pipeline_stages (pipeline_id, name, position)
    select p.id, btrim(p_name), coalesce((select max(s.position) + 1
      from public.pipeline_stages s where s.pipeline_id = p.id), 0)
    from public.pipelines p where p.id = p_pipeline and p.archived_at is null
    returning id into v_id;
  else
    update public.pipeline_stages s set name = btrim(p_name)
      where s.id = p_id and s.archived_at is null returning s.id into v_id;
  end if;
  if v_id is not null then
    insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
    values (p_viewer, 'pipeline_stages', v_id,
      case when p_id is null then 'create' else 'update' end,
      case when p_id is not null then jsonb_build_object('name', v_old) end,
      jsonb_build_object('name', btrim(p_name)));
  end if;
  return v_id;
end $$;

create or replace function public.crm_pipeline_shift(p_viewer uuid, p_id uuid, p_step int)
returns uuid
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
declare
  v_ids uuid[];
  v_was uuid[];
  v_at int;
begin
  if public.crm_pipeline_viewer(p_viewer, 'pipeline.manage', false) is null
    or p_step not in (-1, 1) then
    return null;
  end if;
  perform pg_advisory_xact_lock(851, 0);
  select array_agg(p.id order by p.position, p.id) into v_ids
    from public.pipelines p where p.archived_at is null;
  v_at := array_position(v_ids, p_id);
  if v_at is null or v_at + p_step < 1 or v_at + p_step > cardinality(v_ids) then
    return null;
  end if;
  v_was := v_ids;
  v_ids[v_at] := v_ids[v_at + p_step];
  v_ids[v_at + p_step] := p_id;
  update public.pipelines p set position = o.n - 1
    from unnest(v_ids) with ordinality o(id, n)
    where p.id = o.id and p.position is distinct from o.n - 1;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (p_viewer, 'pipelines', p_id, 'reorder', jsonb_build_object('order', to_jsonb(v_was)),
    jsonb_build_object('order', to_jsonb(v_ids)));
  return p_id;
end $$;

create or replace function public.crm_stage_shift(p_viewer uuid, p_id uuid, p_step int)
returns uuid
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
declare
  v_ids uuid[];
  v_was uuid[];
  v_at int;
begin
  if public.crm_pipeline_viewer(p_viewer, 'pipeline.manage', false) is null
    or p_step not in (-1, 1) then
    return null;
  end if;
  perform pg_advisory_xact_lock(851, 0);
  select array_agg(s.id order by s.position, s.id) into v_ids
    from public.pipeline_stages s
    where s.archived_at is null and s.pipeline_id = (select x.pipeline_id
      from public.pipeline_stages x where x.id = p_id);
  v_at := array_position(v_ids, p_id);
  if v_at is null or v_at + p_step < 1 or v_at + p_step > cardinality(v_ids) then
    return null;
  end if;
  v_was := v_ids;
  v_ids[v_at] := v_ids[v_at + p_step];
  v_ids[v_at + p_step] := p_id;
  update public.pipeline_stages s set position = o.n - 1
    from unnest(v_ids) with ordinality o(id, n)
    where s.id = o.id and s.position is distinct from o.n - 1;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (p_viewer, 'pipeline_stages', p_id, 'reorder', jsonb_build_object('order', to_jsonb(v_was)),
    jsonb_build_object('order', to_jsonb(v_ids)));
  return p_id;
end $$;

create or replace function public.crm_pipeline_archive(
  p_viewer uuid, p_id uuid, p_custom boolean
) returns text
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
begin
  if public.crm_pipeline_viewer(p_viewer, 'pipeline.manage', false) is null then
    return 'forbidden';
  end if;
  perform pg_advisory_xact_lock(851, 0);
  perform 1 from public.pipelines p where p.id = p_id and p.archived_at is null for update;
  if not found then
    return 'not_found';
  end if;
  if exists (select 1 from public.deals d where d.pipeline_id = p_id and d.archived_at is null)
  then
    return 'pipeline_not_empty';
  end if;
  if coalesce(p_custom, false) and public.crm_pipelines_usable(p_id) = 0 then
    return 'pipeline_in_use';
  end if;
  update public.pipelines p set archived_at = now() where p.id = p_id;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (p_viewer, 'pipelines', p_id, 'archive', null, null);
  return 'archived';
end $$;

create or replace function public.crm_stage_archive(p_viewer uuid, p_id uuid, p_custom boolean)
returns text
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
declare
  v_pipeline uuid;
begin
  if public.crm_pipeline_viewer(p_viewer, 'pipeline.manage', false) is null then
    return 'forbidden';
  end if;
  perform pg_advisory_xact_lock(851, 0);
  select s.pipeline_id into v_pipeline from public.pipeline_stages s
    where s.id = p_id and s.archived_at is null;
  perform 1 from public.pipelines p where p.id = v_pipeline for share;
  perform 1 from public.pipeline_stages s where s.id = p_id and s.archived_at is null for update;
  if not found then
    return 'not_found';
  end if;
  if exists (select 1 from public.deals d where d.stage_id = p_id and d.archived_at is null) then
    return 'stage_not_empty';
  end if;
  if coalesce(p_custom, false) and public.crm_pipelines_usable(v_pipeline) = 0
    and not exists (select 1 from public.pipeline_stages s where s.pipeline_id = v_pipeline
      and s.id <> p_id and s.archived_at is null) then
    return 'pipeline_in_use';
  end if;
  update public.pipeline_stages s set archived_at = now() where s.id = p_id;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (p_viewer, 'pipeline_stages', p_id, 'archive', null, null);
  return 'archived';
end $$;

revoke all on function public.crm_pipelines_list(uuid) from public, anon, authenticated;
revoke all on function public.crm_pipelines_usable(uuid) from public, anon, authenticated;
revoke all on function public.crm_pipeline_save(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.crm_stage_save(uuid, uuid, uuid, text)
  from public, anon, authenticated;
revoke all on function public.crm_pipeline_shift(uuid, uuid, int) from public, anon, authenticated;
revoke all on function public.crm_stage_shift(uuid, uuid, int) from public, anon, authenticated;
revoke all on function public.crm_pipeline_archive(uuid, uuid, boolean)
  from public, anon, authenticated;
revoke all on function public.crm_stage_archive(uuid, uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.crm_pipelines_list(uuid) to service_role;
grant execute on function public.crm_pipelines_usable(uuid) to service_role;
grant execute on function public.crm_pipeline_save(uuid, uuid, text) to service_role;
grant execute on function public.crm_stage_save(uuid, uuid, uuid, text) to service_role;
grant execute on function public.crm_pipeline_shift(uuid, uuid, int) to service_role;
grant execute on function public.crm_stage_shift(uuid, uuid, int) to service_role;
grant execute on function public.crm_pipeline_archive(uuid, uuid, boolean) to service_role;
grant execute on function public.crm_stage_archive(uuid, uuid, boolean) to service_role;
