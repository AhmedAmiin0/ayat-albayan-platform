-- One pass of the campaigns job (docs/77-crm-campaigns-plan rules 7, 8, 10-12): the only writer
-- of campaign rows into messages, with exactly the columns queueChatMessage writes.
--   * crm_broadcast_reconcile(id): own rows only (messages_origin_idx). A row its owner dropped
--     stops the person with the reason; a row that expired untried (attempts 0, surely never
--     sent) puts the person back to waiting with try_no + 1, stopped not_sent_in_time after 3;
--     two people that now resolve to one live contact (a merge): the later one stops, merged;
--     replied_at for at most 200 people with an inbound row within 7 days of the send.
--   * crm_broadcast_slice(p): lock 852, then each running campaign for update. Its slots are
--     per_minute minus its own rows still queued, and never past least(day_cap, room) minus the
--     campaign rows of that number since the academy day began (p.day_start, p.rooms from
--     crm_broadcast_room). People waiting are taken for update skip locked, ordered by id; each
--     is resolved to its live contact and checked again: the audience's exclusions, the stop
--     list (crm_marketing_allowed), a message from the person since the start, and rest hours
--     in the person's own zone (23:00-08:00; resolved once per distinct zone). Phone locks 850
--     are taken in hashtext(phone), phone order, as crm_contacts_merge and the thread summary
--     trigger take them. A row is keyed broadcast:<id>:<contact> (a new try only after a surely
--     unsent row adds :<try>), on conflict do nothing, and the existing row's id is read back,
--     so a repeated pass never queues a person twice. It expires at the person's next 23:00.
--     Returns per campaign the rows added, its wait reason, whether it finished and the facts
--     of the hold rule (the last 50 rows finished since run_since; Meta codes seen since).
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_broadcast_slice(jsonb),
--     public.crm_broadcast_send(public.crm_broadcasts, int, jsonb),
--     public.crm_broadcast_reconcile(uuid);

set local lock_timeout = '5s';

create or replace function public.crm_broadcast_reconcile(p_id uuid) returns int
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_n int;
  v_total int := 0;
begin
  update public.crm_broadcast_people p set state = 'stopped',
    reason = case
      when m.error_text = 'opted_out' then 'stopped'
      when m.error_text in ('stopped', 'wrote_after_start', 'became_family', 'cancelled',
        'contact_gone', 'merged', 'not_sent_in_time', 'left_audience') then m.error_text
      else 'left_audience' end
  from public.messages m
  where p.broadcast_id = p_id and p.state = 'queued' and m.id = p.message_id
    and m.status::text = 'failed' and m.error_code = 'dropped';
  get diagnostics v_n = row_count;
  v_total := v_total + v_n;
  update public.crm_broadcast_people p set
    state = case when p.try_no + 1 >= 3 then 'stopped' else 'waiting' end,
    reason = case when p.try_no + 1 >= 3 then 'not_sent_in_time' end,
    message_id = case when p.try_no + 1 >= 3 then p.message_id end,
    try_no = p.try_no + 1
  from public.messages m
  where p.broadcast_id = p_id and p.state = 'queued' and m.id = p.message_id
    and m.status::text = 'failed' and m.error_code = 'expired' and m.attempts = 0;
  get diagnostics v_n = row_count;
  v_total := v_total + v_n;
  update public.crm_broadcast_people p set state = 'stopped', reason = 'merged'
  where p.broadcast_id = p_id and p.state = 'waiting' and exists (
    select 1 from public.crm_broadcast_people q
    join public.contact_identities iq on iq.channel = 'whatsapp' and iq.external_id = q.external_id
    join public.contact_identities ip on ip.channel = 'whatsapp' and ip.external_id = p.external_id
    where q.broadcast_id = p_id and q.id < p.id and q.state in ('waiting', 'queued')
      and iq.contact_id = ip.contact_id);
  get diagnostics v_n = row_count;
  v_total := v_total + v_n;
  update public.crm_broadcast_people p set replied_at = r.at
  from (
    select c.id, min(i.created_at) as at
    from (select p2.id, p2.external_id, m.sent_at
      from public.crm_broadcast_people p2
      join public.messages m on m.id = p2.message_id and m.sent_at is not null
      where p2.broadcast_id = p_id and p2.state = 'queued' and p2.replied_at is null
        and m.sent_at > now() - interval '8 days'
      order by p2.id limit 200) c
    join public.messages i on i.phone_e164 = c.external_id and i.direction = 'inbound'
      and i.created_at > c.sent_at and i.created_at < c.sent_at + interval '7 days'
    group by c.id
  ) r
  where p.id = r.id;
  return v_total;
end $$;

create or replace function public.crm_broadcast_send(
  b public.crm_broadcasts, p_n int, p_zones jsonb
) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  c record;
  k public.contacts;
  v_live uuid;
  v_ids text[];
  v_reason text;
  v_addr text;
  v_found boolean;
  v_zone text;
  v_local time;
  v_stop text;
  v_rested int := 0;
  v_added int := 0;
  v_ok uuid[] := '{}';
  v_phone text;
  v_mid uuid;
  v_key text;
begin
  for c in select p.* from public.crm_broadcast_people p
    where p.broadcast_id = b.id and p.state = 'waiting' and p_zones ? p.contact_id::text
    order by p.id limit p_n for update skip locked
  loop
    v_stop := null;
    select i.contact_id into v_live from public.contact_identities i
      where i.channel = 'whatsapp' and i.external_id = c.external_id;
    if v_live is null then
      v_stop := 'contact_gone';
    else
      select * into k from public.contacts where id = v_live;
      v_ids := array(select i.external_id from public.contact_identities i
        where i.contact_id = v_live and i.channel = 'whatsapp') || c.external_id;
      select a.reason, a.external_id into v_reason, v_addr
        from public.crm_broadcast_audience(
          jsonb_build_object('kind', 'people', 'contact_ids', jsonb_build_array(v_live)),
          b.audience -> 'include', array[v_live]) a;
      v_found := found;
      v_stop := case
        when not v_found and k.guardian_id is not null
          and not coalesce((b.audience -> 'include' ->> 'families')::boolean, false)
          then 'became_family'
        when not v_found then 'left_audience'
        when v_reason = 'stopped' then 'stopped'
        when v_reason is not null or v_addr is distinct from c.external_id then 'left_audience'
        when not public.crm_marketing_allowed('whatsapp', v_ids) then 'stopped'
        when exists (select 1 from public.thread_summaries ts
          where ts.phone_e164::text = any (v_ids) and ts.last_inbound_at > b.started_at)
          then 'wrote_after_start'
      end;
    end if;
    if v_stop is not null then
      update public.crm_broadcast_people set state = 'stopped', reason = v_stop
        where id = c.id;
      continue;
    end if;
    v_zone := coalesce(p_zones ->> c.contact_id::text, public.crm_safe_zone(null));
    v_local := (now() at time zone v_zone)::time;
    if v_local >= time '23:00' or v_local < time '08:00' then
      v_rested := v_rested + 1;
      continue;
    end if;
    v_ok := v_ok || c.id;
  end loop;
  for v_phone in select p.external_id from public.crm_broadcast_people p
    where p.id = any (v_ok) order by hashtext(p.external_id), p.external_id
  loop
    perform pg_advisory_xact_lock(850, hashtext(v_phone));
  end loop;
  for c in select p.*, k2.lead_id, k2.guardian_id from public.crm_broadcast_people p
    join public.contact_identities i on i.channel = 'whatsapp' and i.external_id = p.external_id
    join public.contacts k2 on k2.id = i.contact_id
    where p.id = any (v_ok) order by p.id
  loop
    v_key := 'broadcast:' || b.id || ':' || c.contact_id
      || case when c.try_no > 0 then ':' || c.try_no else '' end;
    v_zone := coalesce(p_zones ->> c.contact_id::text, public.crm_safe_zone(null));
    v_mid := null;
    insert into public.messages (direction, status, channel, phone_e164, number_id, line,
      lead_id, guardian_id, template_key, template_params, scheduled_for, expires_at,
      created_by, send_lane, origin_kind, origin_id, dedup_key)
    values ('outbound', 'queued', 'whatsapp', c.external_id, b.sender_key, 'chat', c.lead_id,
      c.guardian_id, b.template_key, c.params, now(),
      public.crm_broadcast_next_rest(now(), v_zone), null, 'slow', 'broadcast', b.id, v_key)
    on conflict (dedup_key) do nothing
    returning id into v_mid;
    if v_mid is null then
      select m.id into v_mid from public.messages m where m.dedup_key = v_key;
    else
      v_added := v_added + 1;
    end if;
    update public.crm_broadcast_people set state = 'queued', message_id = v_mid
      where id = c.id;
  end loop;
  return jsonb_build_object('added', v_added, 'rested', v_rested);
end $$;

create or replace function public.crm_broadcast_slice(p jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  b public.crm_broadcasts;
  v_day_start timestamptz := (p ->> 'day_start')::timestamptz;
  v_out jsonb := '[]'::jsonb;
  v_changed int;
  v_queued int;
  v_today int;
  v_room int;
  v_n int;
  v_sent jsonb;
  v_wait text;
  v_zones jsonb;
  v_hold jsonb;
begin
  if v_day_start is null then
    raise exception 'crm_broadcast_slice: day_start is required' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(852, 0);
  for b in select * from public.crm_broadcasts where state = 'running' order by id for update
  loop
    v_changed := public.crm_broadcast_reconcile(b.id);
    v_sent := jsonb_build_object('added', 0, 'rested', 0);
    v_wait := null;
    if not exists (select 1 from public.wa_numbers w where w.id = b.sender_key and w.enabled) then
      v_out := v_out || jsonb_build_object('id', b.id, 'version', b.version, 'name', b.name,
        'added', 0, 'finished', false, 'sender_gone', true);
      continue;
    end if;
    select count(*) into v_queued from public.messages m
      where m.origin_id = b.id and m.status::text = 'queued';
    select count(*) into v_today from public.messages m
      where m.number_id = b.sender_key and m.direction = 'outbound'
        and m.created_at >= v_day_start and m.origin_kind = 'broadcast';
    v_room := coalesce((p -> 'rooms' ->> b.sender_key::text)::int, 0);
    v_n := least(b.per_minute - v_queued, least(b.day_cap, v_room) - v_today);
    v_wait := case when v_room - v_today <= 0 then 'no_room'
      when b.day_cap - v_today <= 0 then 'day_cap' end;
    if v_n > 0 then
      select coalesce(jsonb_object_agg(z.contact_id, public.crm_safe_zone(z.tz)), '{}'::jsonb)
        into v_zones
      -- Only people in their day are picked, so those resting never hold the head of the queue.
      from (select p2.contact_id, coalesce(g.tz, l.tz) tz
        from public.crm_broadcast_people p2
        join public.contacts k on k.id = p2.contact_id
        left join public.guardians g on g.id = k.guardian_id
        left join public.leads l on l.id = k.lead_id
        where p2.broadcast_id = b.id and p2.state = 'waiting'
          and (now() at time zone public.crm_safe_zone(coalesce(g.tz, l.tz)))::time
            between time '08:00' and time '22:59:59'
        order by p2.id limit v_n) z;
      v_sent := public.crm_broadcast_send(b, v_n, v_zones);
      if v_zones = '{}'::jsonb and exists (select 1 from public.crm_broadcast_people q
          where q.broadcast_id = b.id and q.state = 'waiting') then
        v_sent := v_sent || jsonb_build_object('rested', 1);
      end if;
    end if;
    v_wait := case when (v_sent ->> 'added')::int > 0 then null
      when v_wait is not null then v_wait
      when (v_sent ->> 'rested')::int > 0 then 'rest' end;
    update public.crm_broadcasts set wait_reason = v_wait where id = b.id;
    select jsonb_build_object(
      'finished_rows', count(*),
      'failed_rows', count(*) filter (where x.status::text = 'failed'),
      'codes', coalesce((select jsonb_agg(distinct m.error_code) from public.messages m
        where m.origin_id = b.id and m.status::text = 'failed' and m.updated_at > b.run_since
          and m.error_code in ('131048', '131042', '190', '132015')), '[]'::jsonb))
      into v_hold
    from (select m.status from public.messages m
      where m.origin_id = b.id and m.updated_at > b.run_since
        and m.dedup_key not like 'broadcast:test:%'
        and (m.status::text in ('sent', 'delivered', 'read', 'sent_manually')
          or (m.status::text = 'failed' and m.error_code is distinct from 'dropped'
            and not (m.error_code = 'expired' and m.attempts = 0)))
      order by m.updated_at desc limit 50) x;
    if (v_sent ->> 'added')::int > 0 or v_changed > 0 then
      perform public.crm_broadcast_tell(b.id, gen_random_uuid());
    end if;
    v_out := v_out || jsonb_build_object('id', b.id, 'version', b.version, 'name', b.name,
      'added', (v_sent ->> 'added')::int, 'wait_reason', v_wait, 'hold', v_hold,
      'finished', not exists (select 1 from public.crm_broadcast_people q
        where q.broadcast_id = b.id and q.state = 'waiting')
        and not exists (select 1 from public.messages m
          where m.origin_id = b.id and m.status::text = 'queued'));
  end loop;
  return jsonb_build_object('campaigns', v_out);
end $$;

revoke all on function public.crm_broadcast_reconcile(uuid) from public, anon, authenticated;
revoke all on function public.crm_broadcast_send(public.crm_broadcasts, int, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_broadcast_slice(jsonb) from public, anon, authenticated;
grant execute on function public.crm_broadcast_slice(jsonb) to service_role;
