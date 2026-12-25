-- The reads of «الحملات» (docs/77-crm-campaigns-plan rules 13, 15). Every read takes the viewer
-- and checks again what the API checked: an enabled profile whose role has the admin base and
-- holds broadcast.send (crm_broadcast_may). Names need inbox.read over everyone
-- (crm_broadcast_sees); without it a read answers counts only, and the people page refuses
-- (42501 needs_inbox_read).
--   * crm_broadcast_outcome(state, status, error_code, attempts): the person's outcome from its
--     rows, the twin of broadcastOutcomeOf in @ab/shared.
--   * crm_broadcast_preview(viewer, id): a draft's counts from crm_broadcast_audience, counted
--     exactly as crm_broadcast_move counts them; a started campaign's stored counts. One sample
--     name only for a viewer who sees names.
--   * crm_broadcast_counts(viewer, ids): outcome counts per campaign.
--   * crm_broadcast_people_page(viewer, id, outcome, after, limit): keyset on the people id.
--   * crm_broadcast_send_check(message): what the campaign's before-send owner needs about one
--     queued row, in one read: the campaign's state, a test copy or not, the person's state and
--     reason, whether the address still has a live contact, a family without the tick, a message
--     from the person since the start, its addresses and its zone (crm_safe_zone).
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_broadcast_send_check(uuid),
--     public.crm_broadcast_people_page(uuid, uuid, text, uuid, int),
--     public.crm_broadcast_counts(uuid, uuid[]), public.crm_broadcast_preview(uuid, uuid),
--     public.crm_broadcast_outcome(text, text, text, int), public.crm_broadcast_sees(uuid),
--     public.crm_broadcast_may(uuid);

set local lock_timeout = '5s';

create or replace function public.crm_broadcast_may(p_viewer uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((select r.base_role::text = 'admin'
      and public.crm_inbox_holds(r.id, 'broadcast.send')
    from public.roles r where r.id = public.crm_inbox_role(p_viewer, null)), false)
$$;

create or replace function public.crm_broadcast_sees(p_viewer uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((select s.can_read and s.everyone
    from public.crm_inbox_scope(p_viewer, null) s), false)
$$;

create or replace function public.crm_broadcast_outcome(
  p_state text, p_status text, p_code text, p_attempts int
) returns text
  language sql immutable set search_path = '' as $$
  select case
    when p_state <> 'queued' or p_status is null then p_state
    when p_status = 'failed' and p_code = 'dropped' then 'stopped'
    when p_status = 'failed' and (p_code in ('uncertain', 'crm_uncertain')
      or (p_code = 'expired' and coalesce(p_attempts, 0) > 0)) then 'uncertain'
    when p_status = 'sent_manually' then 'sent'
    else p_status
  end
$$;

create or replace function public.crm_broadcast_preview(p_viewer uuid, p_id uuid)
returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare
  b public.crm_broadcasts;
  v_audience jsonb;
  v_total int := 0;
  v_left jsonb := '{}'::jsonb;
  v_sample text;
  v_sees boolean := public.crm_broadcast_sees(p_viewer);
begin
  if not public.crm_broadcast_may(p_viewer) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into b from public.crm_broadcasts where id = p_id;
  if not found then
    return null;
  end if;
  if b.state <> 'draft' then
    return jsonb_build_object('total', coalesce(b.people_total, 0), 'left_out', b.left_out,
      'counts_only', not v_sees, 'sample_name', null);
  end if;
  v_audience := b.audience;
  if v_audience is not null then
    with a as (
      select * from public.crm_broadcast_audience(v_audience -> 'source',
        v_audience -> 'include', null)
    )
    select (select count(distinct a.external_id) from a
        where a.reason is null and a.external_id is not null)::int,
      coalesce((select jsonb_object_agg(r.reason, r.n) from (select a.reason, count(*) n
        from a where a.reason is not null group by a.reason) r), '{}'::jsonb),
      (select public.crm_broadcast_first_name(k.display_name) from a
        join public.contacts k on k.id = a.contact_id
        where a.reason is null and a.external_id is not null order by a.contact_id limit 1)
      into v_total, v_left, v_sample;
  end if;
  return jsonb_build_object('total', v_total, 'left_out', v_left, 'counts_only', not v_sees,
    'sample_name', case when v_sees then v_sample end);
end $$;

create or replace function public.crm_broadcast_counts(p_viewer uuid, p_ids uuid[])
returns table (broadcast_id uuid, outcome text, n int)
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.crm_broadcast_may(p_viewer) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  select p.broadcast_id,
    public.crm_broadcast_outcome(p.state, m.status::text, m.error_code, m.attempts),
    count(*)::int
  from public.crm_broadcast_people p
  left join public.messages m on m.id = p.message_id
  where p.broadcast_id = any (p_ids)
  group by 1, 2;
end $$;

create or replace function public.crm_broadcast_people_page(
  p_viewer uuid, p_id uuid, p_outcome text, p_after uuid, p_limit int
) returns table (
  id uuid, contact_id uuid, name text, outcome text, reason text, error_code text,
  sent_at timestamptz, replied_at timestamptz
)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.crm_broadcast_may(p_viewer) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not public.crm_broadcast_sees(p_viewer) then
    raise exception 'needs_inbox_read' using errcode = '42501';
  end if;
  return query
  select x.id, x.contact_id, x.name, x.outcome, x.reason, x.error_code, x.sent_at, x.replied_at
  from (
    select p.id, p.contact_id, k.display_name as name,
      public.crm_broadcast_outcome(p.state, m.status::text, m.error_code, m.attempts) outcome,
      p.reason, m.error_code, m.sent_at, p.replied_at
    from public.crm_broadcast_people p
    left join public.messages m on m.id = p.message_id
    left join public.contacts k on k.id = p.contact_id
    where p.broadcast_id = p_id and (p_after is null or p.id > p_after)
  ) x
  where p_outcome is null or x.outcome = p_outcome
  order by x.id
  limit least(greatest(coalesce(p_limit, 25), 1), 100) + 1;
end $$;

create or replace function public.crm_broadcast_send_check(p_message uuid) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare
  m record;
  b public.crm_broadcasts;
  p public.crm_broadcast_people;
  k public.contacts;
  v_ids text[];
  v_tz text;
begin
  select g.origin_id, g.dedup_key, g.phone_e164::text as phone into m
    from public.messages g where g.id = p_message and g.origin_kind = 'broadcast';
  if not found then
    return jsonb_build_object('found', false);
  end if;
  select * into b from public.crm_broadcasts where id = m.origin_id;
  if not found then
    return jsonb_build_object('found', false);
  end if;
  select * into p from public.crm_broadcast_people where message_id = p_message;
  select c.* into k from public.contact_identities i join public.contacts c on c.id = i.contact_id
    where i.channel = 'whatsapp' and i.external_id = m.phone;
  v_ids := array(select i.external_id from public.contact_identities i
    where i.contact_id = k.id and i.channel = 'whatsapp') || m.phone;
  select coalesce(g.tz, l.tz) into v_tz from public.contacts c
    left join public.guardians g on g.id = c.guardian_id
    left join public.leads l on l.id = c.lead_id where c.id = k.id;
  return jsonb_build_object(
    'found', true,
    'state', b.state,
    'test', coalesce(m.dedup_key like 'broadcast:test:%', false),
    'person_state', p.state,
    'person_reason', p.reason,
    'live', k.id is not null,
    'family_without_tick', k.guardian_id is not null
      and not coalesce((b.audience -> 'include' ->> 'families')::boolean, false),
    'wrote_after_start', b.started_at is not null and exists (
      select 1 from public.thread_summaries ts
      where ts.phone_e164::text = any (v_ids) and ts.last_inbound_at > b.started_at),
    'addresses', to_jsonb(v_ids),
    'zone', public.crm_safe_zone(v_tz));
end $$;

revoke all on function public.crm_broadcast_send_check(uuid) from public, anon, authenticated;
grant execute on function public.crm_broadcast_send_check(uuid) to service_role;
revoke all on function public.crm_broadcast_may(uuid) from public, anon, authenticated;
revoke all on function public.crm_broadcast_sees(uuid) from public, anon, authenticated;
revoke all on function public.crm_broadcast_outcome(text, text, text, int)
  from public, anon, authenticated;
revoke all on function public.crm_broadcast_preview(uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_broadcast_counts(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.crm_broadcast_people_page(uuid, uuid, text, uuid, int)
  from public, anon, authenticated;
grant execute on function public.crm_broadcast_may(uuid) to service_role;
grant execute on function public.crm_broadcast_sees(uuid) to service_role;
grant execute on function public.crm_broadcast_preview(uuid, uuid) to service_role;
grant execute on function public.crm_broadcast_counts(uuid, uuid[]) to service_role;
grant execute on function public.crm_broadcast_people_page(uuid, uuid, text, uuid, int)
  to service_role;
