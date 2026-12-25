-- The writes of a deal (docs/77-crm-pipeline-plan «Custom pipelines and deals»). Each answers an
-- outcome the API maps to its status; none touches a lead, a booking or a message.
--   1. crm_deal_event(deal, from, to): deal.stage_changed {deal_id, from, to} (from null when
--      created, to null when archived) into the outbox in the caller's transaction, then the
--      broadcast of crm_pipeline_send (migration 110), whose failure is only a warning.
--   2. crm_deal_create(viewer, pipeline, stage, contact, title): 'created' | 'forbidden' |
--      'contact_missing' | 'stage_missing'. It first locks the live contact for share, so a merge
--      or an absorb either waits for it (and then moves the new deal) or has already emptied the
--      contact (no row: 404). Then crm_deal_stage_lock: the live pipeline, then the live stage,
--      each for share, so neither is archived meanwhile; an archive that came first makes it wait
--      and then refuses it (stage_missing). Every deal write takes them in this order.
--   3. crm_deal_move(viewer, deal, from, to): free within one pipeline, by compare-and-set:
--      'moved' | 'same' (already there: no audit row, no event) | 'stage_changed' (with the
--      current stage) | 'not_found' | 'stage_missing' | 'forbidden'. Never locks the contact;
--      takes crm_deal_stage_lock on the target stage before the deal row.
--   4. crm_deal_update(viewer, deal, title, archive): 'saved' | 'not_found' | 'forbidden'.
-- Writes need pipeline.move and contacts.read on an admin or sales base role, and a contact the
-- viewer may see (a deal with no contact: the admin only). The audit row and the event go in the
-- same transaction as the write. Each write waits at most 3 s for a lock. Service role only.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_deal_update(uuid, uuid, text, boolean),
--     public.crm_deal_move(uuid, uuid, uuid, uuid),
--     public.crm_deal_create(uuid, uuid, uuid, uuid, text),
--     public.crm_deal_stage_lock(uuid, uuid),
--     public.crm_deal_seen(uuid, public.user_role, uuid), public.crm_deal_event(uuid, uuid, uuid);

set local lock_timeout = '5s';

create or replace function public.crm_deal_event(p_deal uuid, p_from uuid, p_to uuid)
returns void
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
declare
  v_payload jsonb := jsonb_build_object('deal_id', p_deal, 'from', p_from, 'to', p_to);
begin
  perform public.enqueue_domain_event('deal.stage_changed', v_payload, gen_random_uuid());
  begin
    perform public.crm_pipeline_send('deal.stage_changed', v_payload);
  exception when others then
    raise warning 'crm_deal_event send %: % (%)', p_deal, sqlerrm, sqlstate;
  end;
end $$;

create or replace function public.crm_deal_seen(
  p_viewer uuid, p_base public.user_role, p_contact uuid
) returns boolean
  language sql stable security definer set search_path = '' as $$
  select case when p_contact is null then p_base = 'admin'
    else exists (select 1 from public.crm_contacts_visible(p_viewer, array[p_contact])) end
$$;

create or replace function public.crm_deal_stage_lock(p_pipeline uuid, p_stage uuid)
returns boolean
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
begin
  perform 1 from public.pipelines p where p.id = p_pipeline and p.archived_at is null for share;
  if not found then
    return false;
  end if;
  perform 1 from public.pipeline_stages s
    where s.id = p_stage and s.pipeline_id = p_pipeline and s.archived_at is null for share;
  return found;
end $$;

create or replace function public.crm_deal_create(
  p_viewer uuid, p_pipeline uuid, p_stage uuid, p_contact uuid, p_title text
) returns table (outcome text, deal_id uuid, stage_id uuid)
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
#variable_conflict use_column
declare
  v_base public.user_role := public.crm_pipeline_viewer(p_viewer, 'pipeline.move', true);
  v_id uuid;
begin
  if v_base is null then
    return query select 'forbidden', null::uuid, null::uuid;
    return;
  end if;
  perform 1 from (
    select 1 from public.contacts where id = p_contact and emptied_at is null for share
  ) c;
  if not found or not public.crm_deal_seen(p_viewer, v_base, p_contact) then
    return query select 'contact_missing', null::uuid, null::uuid;
    return;
  end if;
  if not public.crm_deal_stage_lock(p_pipeline, p_stage) then
    return query select 'stage_missing', null::uuid, null::uuid;
    return;
  end if;
  insert into public.deals (pipeline_id, stage_id, contact_id, title)
  values (p_pipeline, p_stage, p_contact, btrim(p_title)) returning id into v_id;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (p_viewer, 'deals', v_id, 'create', null, jsonb_build_object('pipeline_id', p_pipeline,
    'stage_id', p_stage, 'contact_id', p_contact));
  perform public.crm_deal_event(v_id, null, p_stage);
  return query select 'created', v_id, p_stage;
end $$;

create or replace function public.crm_deal_move(
  p_viewer uuid, p_deal uuid, p_from uuid, p_to uuid
) returns table (outcome text, deal_id uuid, stage_id uuid)
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
#variable_conflict use_column
declare
  v_base public.user_role := public.crm_pipeline_viewer(p_viewer, 'pipeline.move', true);
  v_deal public.deals%rowtype;
  v_now uuid;
begin
  if v_base is null then
    return query select 'forbidden', null::uuid, null::uuid;
    return;
  end if;
  select * into v_deal from public.deals x where x.id = p_deal and x.archived_at is null;
  if not found or not public.crm_deal_seen(p_viewer, v_base, v_deal.contact_id) then
    return query select 'not_found', null::uuid, null::uuid;
    return;
  end if;
  if v_deal.stage_id = p_to then
    return query select 'same', p_deal, p_to;
    return;
  end if;
  if not public.crm_deal_stage_lock(v_deal.pipeline_id, p_to) then
    return query select 'stage_missing', p_deal, v_deal.stage_id;
    return;
  end if;
  update public.deals d set stage_id = p_to, stage_changed_at = now()
    where d.id = p_deal and d.stage_id = p_from and d.archived_at is null;
  if not found then
    select x.stage_id into v_now from public.deals x
      where x.id = p_deal and x.archived_at is null;
    return query select case when v_now is null then 'not_found'
      when v_now = p_to then 'same' else 'stage_changed' end, p_deal, v_now;
    return;
  end if;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (p_viewer, 'deals', p_deal, 'stage_change', jsonb_build_object('stage_id', p_from),
    jsonb_build_object('stage_id', p_to, 'via', 'pipeline'));
  perform public.crm_deal_event(p_deal, p_from, p_to);
  return query select 'moved', p_deal, p_to;
end $$;

create or replace function public.crm_deal_update(
  p_viewer uuid, p_deal uuid, p_title text, p_archive boolean
) returns table (outcome text, deal_id uuid, stage_id uuid)
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
#variable_conflict use_column
declare
  v_base public.user_role := public.crm_pipeline_viewer(p_viewer, 'pipeline.move', true);
  v_deal public.deals%rowtype;
begin
  if v_base is null then
    return query select 'forbidden', null::uuid, null::uuid;
    return;
  end if;
  select * into v_deal from public.deals x
    where x.id = p_deal and x.archived_at is null for update;
  if not found or not public.crm_deal_seen(p_viewer, v_base, v_deal.contact_id) then
    return query select 'not_found', null::uuid, null::uuid;
    return;
  end if;
  update public.deals x set title = coalesce(nullif(btrim(p_title), ''), x.title),
    archived_at = case when coalesce(p_archive, false) then now() end
    where x.id = p_deal;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (p_viewer, 'deals', p_deal, case when coalesce(p_archive, false) then 'archive'
    else 'update' end, jsonb_build_object('title', v_deal.title),
    jsonb_build_object('title', coalesce(nullif(btrim(p_title), ''), v_deal.title)));
  if coalesce(p_archive, false) then
    perform public.crm_deal_event(p_deal, v_deal.stage_id, null);
  end if;
  return query select 'saved', p_deal, v_deal.stage_id;
end $$;

revoke all on function public.crm_deal_event(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_deal_seen(uuid, public.user_role, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_deal_stage_lock(uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_deal_create(uuid, uuid, uuid, uuid, text)
  from public, anon, authenticated;
revoke all on function public.crm_deal_move(uuid, uuid, uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_deal_update(uuid, uuid, text, boolean)
  from public, anon, authenticated;
grant execute on function public.crm_deal_event(uuid, uuid, uuid) to service_role;
grant execute on function public.crm_deal_seen(uuid, public.user_role, uuid) to service_role;
grant execute on function public.crm_deal_stage_lock(uuid, uuid) to service_role;
grant execute on function public.crm_deal_create(uuid, uuid, uuid, uuid, text) to service_role;
grant execute on function public.crm_deal_move(uuid, uuid, uuid, uuid) to service_role;
grant execute on function public.crm_deal_update(uuid, uuid, text, boolean) to service_role;
