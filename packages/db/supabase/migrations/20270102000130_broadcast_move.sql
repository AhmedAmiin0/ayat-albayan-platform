-- The only writers of a campaign's state (docs/77-crm-campaigns-plan rules 9, 10, 16).
--   * crm_broadcast_move(id, actor, from, to, version, seen): compare and set on (state, version);
--     a stale call returns { changed: false, state, version } and writes nothing. Moves: draft →
--     scheduled | running | cancelled; scheduled → draft | running | cancelled; running → paused |
--     held | done | cancelled; paused, held → running | cancelled. Anything else is 22023.
--     From a draft it writes the people of crm_broadcast_audience and compares their counts with
--     what the person saw (seen.total, seen.left_out) in the same transaction: any difference
--     raises estimate_changed (P0001) with the new counts in its detail, so nothing starts. An
--     empty audience raises empty_audience. A held move carries seen.held_reason, a scheduled
--     one seen.starts_at.
--     A running sender already busy: «now» answers { changed: false, code: sender_busy }; a
--     scheduled campaign stays scheduled with wait_reason sender_busy.
--     One audit_log row (ids and counts only) and one broadcast.updated event per change.
--   * crm_broadcasts_pause_all(reason): running → paused and scheduled → draft (its people
--     deleted), with no version, so it is never refused; an audit row per campaign it changed.
-- Both take lock 852 first, the slice's order. Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_broadcasts_pause_all(text),
--     public.crm_broadcast_move(uuid, uuid, text, text, int, jsonb),
--     public.crm_broadcast_tell(uuid, uuid), public.crm_broadcast_audit(uuid, uuid, text, jsonb);

set local lock_timeout = '5s';

-- The event and the staff live topic (crm_broadcasts_changed, ids only), as crm_contacts_tell.
create or replace function public.crm_broadcast_tell(p_id uuid, p_event uuid) returns void
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_payload jsonb := jsonb_build_object('broadcast_id', p_id);
begin
  perform public.enqueue_domain_event('broadcast.updated', v_payload, p_event);
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(jsonb_build_object('kind', 'broadcast.updated', 'payload', v_payload),
      'crm_broadcasts_changed', 'inbox:staff', true);
  end if;
end $$;

create or replace function public.crm_broadcast_audit(
  p_id uuid, p_actor uuid, p_action text, p_after jsonb
) returns void
  language sql volatile security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (p_actor, 'crm_broadcasts', p_id, p_action, null, p_after)
$$;

create or replace function public.crm_broadcast_move(
  p_id uuid, p_actor uuid, p_from text, p_to text, p_version int, p_seen jsonb
) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  b public.crm_broadcasts;
  v_audience jsonb;
  v_total int;
  v_left jsonb;
  v_action text;
  v_moves constant text[] := array['draft>scheduled', 'draft>running', 'draft>cancelled',
    'scheduled>draft', 'scheduled>running', 'scheduled>cancelled', 'running>paused',
    'running>held', 'running>done', 'running>cancelled', 'paused>running', 'paused>cancelled',
    'held>running', 'held>cancelled'];
begin
  if not (p_from || '>' || p_to) = any (v_moves) then
    raise exception 'crm_broadcast_move: % to % is no move', p_from, p_to using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(852, 0);
  select * into b from public.crm_broadcasts where id = p_id for update;
  if not found then
    return jsonb_build_object('changed', false, 'code', 'not_found');
  end if;
  if b.state <> p_from or b.version <> p_version then
    return jsonb_build_object('changed', false, 'code', 'state_changed', 'state', b.state,
      'version', b.version);
  end if;
  if p_to = 'running' and exists (select 1 from public.crm_broadcasts o
      where o.sender_key = b.sender_key and o.state = 'running' and o.id <> b.id) then
    if p_from = 'scheduled' then
      update public.crm_broadcasts set wait_reason = 'sender_busy' where id = b.id;
    end if;
    return jsonb_build_object('changed', false, 'code', 'sender_busy', 'state', b.state,
      'version', b.version);
  end if;
  if p_from = 'draft' and p_to in ('scheduled', 'running') then
    if b.sender_key is null or b.template_key is null or b.audience is null then
      return jsonb_build_object('changed', false, 'code', 'template_not_ready',
        'state', b.state, 'version', b.version);
    end if;
    v_audience := b.audience;
    if v_audience -> 'source' ->> 'kind' = 'view' then
      v_audience := jsonb_set(v_audience, '{source}',
        public.crm_broadcast_view_filter((v_audience -> 'source' ->> 'view_id')::uuid));
    end if;
    with a as (
      select * from public.crm_broadcast_audience(v_audience -> 'source',
        v_audience -> 'include', null)
    ),
    kept as (
      select distinct on (a.external_id) a.contact_id, a.external_id, a.reason
      from a where a.external_id is not null
      order by a.external_id, (a.reason is null) desc, a.contact_id
    ),
    ins as (
      insert into public.crm_broadcast_people (broadcast_id, contact_id, external_id, params,
        state, reason)
      select b.id, kp.contact_id, kp.external_id,
        public.crm_broadcast_values(b.params, k.display_name),
        case when kp.reason is null then 'waiting' else 'left_out' end, kp.reason
      from kept kp join public.contacts k on k.id = kp.contact_id
      returning state
    )
    select (select count(*) from ins where state = 'waiting')::int,
      coalesce((select jsonb_object_agg(r.reason, r.n) from (select a.reason, count(*) n
        from a where a.reason is not null group by a.reason) r), '{}'::jsonb)
      into v_total, v_left;
    if v_total <> coalesce((p_seen ->> 'total')::int, -1)
      or v_left <> coalesce(p_seen -> 'left_out', '{}'::jsonb) then
      raise exception 'estimate_changed' using errcode = 'P0001',
        detail = jsonb_build_object('total', v_total, 'left_out', v_left)::text;
    end if;
    if v_total = 0 then
      raise exception 'empty_audience' using errcode = 'P0001';
    end if;
    update public.crm_broadcasts set audience = v_audience, people_total = v_total,
      left_out = v_left where id = b.id;
  end if;
  if p_from = 'scheduled' and p_to = 'draft' then
    delete from public.crm_broadcast_people where broadcast_id = b.id;
  end if;
  update public.crm_broadcasts set
    state = p_to,
    version = version + 1,
    wait_reason = null,
    held_reason = case when p_to = 'held' then p_seen ->> 'held_reason' end,
    people_total = case when p_to = 'draft' then null else people_total end,
    left_out = case when p_to = 'draft' then '{}'::jsonb else left_out end,
    started_at = case when p_to = 'running' and started_at is null then now() else started_at end,
    run_since = case when p_to = 'running' then now() else run_since end,
    starts_at = case when p_to = 'scheduled' then (p_seen ->> 'starts_at')::timestamptz
      when p_to = 'draft' then null else starts_at end,
    started_by = case when p_from = 'draft' then p_actor else started_by end,
    finished_at = case when p_to in ('done', 'cancelled') then now() else finished_at end
  where id = b.id
  returning * into b;
  v_action := 'broadcast_' || case
    when p_to = 'draft' then 'unscheduled'
    when p_to = 'running' and p_from in ('paused', 'held') then 'resumed'
    when p_to in ('running', 'scheduled') then 'started'
    else p_to end;
  perform public.crm_broadcast_audit(b.id, p_actor, v_action,
    jsonb_build_object('state', b.state, 'version', b.version, 'people', b.people_total));
  perform public.crm_broadcast_tell(b.id,
    public.domain_event_id('broadcast:' || b.id || ':' || b.version));
  return jsonb_build_object('changed', true, 'state', b.state, 'version', b.version);
exception when unique_violation then
  return jsonb_build_object('changed', false, 'code', 'sender_busy');
end $$;

create or replace function public.crm_broadcasts_pause_all(p_reason text) returns int
  language plpgsql volatile security definer set search_path = '' as $$
declare
  b record;
  v_count int := 0;
begin
  perform pg_advisory_xact_lock(852, 0);
  for b in select id, state from public.crm_broadcasts
    where state in ('running', 'scheduled') order by id for update
  loop
    if b.state = 'scheduled' then
      delete from public.crm_broadcast_people where broadcast_id = b.id;
    end if;
    update public.crm_broadcasts set
      state = case when b.state = 'running' then 'paused' else 'draft' end,
      wait_reason = case when b.state = 'running' then p_reason end,
      people_total = case when b.state = 'scheduled' then null else people_total end,
      left_out = case when b.state = 'scheduled' then '{}'::jsonb else left_out end,
      version = version + 1
    where id = b.id;
    perform public.crm_broadcast_audit(b.id, null,
      case when b.state = 'running' then 'broadcast_paused' else 'broadcast_unscheduled' end,
      jsonb_build_object('reason', p_reason));
    perform public.crm_broadcast_tell(b.id, gen_random_uuid());
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

revoke all on function public.crm_broadcast_tell(uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_broadcast_audit(uuid, uuid, text, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_broadcast_move(uuid, uuid, text, text, int, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_broadcasts_pause_all(text) from public, anon, authenticated;
grant execute on function public.crm_broadcast_move(uuid, uuid, text, text, int, jsonb)
  to service_role;
grant execute on function public.crm_broadcasts_pause_all(text) to service_role;
