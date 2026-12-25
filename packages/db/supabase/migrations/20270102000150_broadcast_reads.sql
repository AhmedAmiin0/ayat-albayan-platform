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
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_broadcast_people_page(uuid, uuid, text, uuid, int),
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
