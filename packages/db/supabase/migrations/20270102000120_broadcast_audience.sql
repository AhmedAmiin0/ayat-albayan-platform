-- Who a campaign may reach (docs/77-crm-campaigns-plan rules 2-8, 14).
--   * crm_safe_zone(zone): the zone when Postgres knows it, else the academy's; a bad free-text
--     zone never fails a statement. Callers resolve the distinct zones once per statement.
--   * crm_broadcast_next_rest(now, zone): the next 23:00 in the zone, strictly after now.
--   * crm_broadcast_first_name(name): the first word of a name; a name with 7 or more digits of
--     any script is a number, not a name (null).
--   * crm_broadcast_values(params, name): the template values of one person, fixed at the start.
--   * crm_broadcast_view_filter(view): a saved view's filters as a filter source. Only the view,
--     tag, stage and field value are usable; a search, a channel, an owner or the unowned view
--     refuse the view (22023 view_not_usable), never widen it.
--   * crm_broadcast_audience(rules, include, only): one row per member, reason null = in. Never
--     members: a contact without a lead or a guardian, a teacher, staff (an enabled profile that
--     is not a guardian or a student), a job applicant, an academy number, a family without the
--     tick, a person whose only numbers are students' own. Left out, first reason wins: stopped,
--     never_wrote, recent_ad, no_address, wrong_number. The address is crm_contact_address
--     (never a student's own number). No «everyone»: an unknown source is 22023.
--   * crm_broadcast_room(number, zone): the number's limit minus 1.2 × its busiest day of the
--     last 14 academy days (distinct phones, campaign rows aside); limit unknown = 250.
--   * crm_broadcast_test(id, viewer): one copy to the viewer's own phone, at most one a minute
--     (lock 852), counted in the day, never in the results.
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_broadcast_test(uuid, uuid),
--     public.crm_broadcast_room(uuid, text), public.crm_broadcast_audience(jsonb, jsonb, uuid[]),
--     public.crm_broadcast_view_filter(uuid), public.crm_broadcast_values(jsonb, text),
--     public.crm_broadcast_first_name(text), public.crm_broadcast_next_rest(timestamptz, text),
--     public.crm_safe_zone(text);

set local lock_timeout = '5s';

create or replace function public.crm_safe_zone(p_zone text) returns text
  language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select z.name from pg_catalog.pg_timezone_names z where z.name = p_zone),
    (select s.value #>> '{}' from public.settings s where s.key = 'academy_timezone'),
    'Asia/Riyadh')
$$;

create or replace function public.crm_broadcast_next_rest(p_now timestamptz, p_zone text)
  returns timestamptz
  language sql stable security definer set search_path = '' as $$
  select case
    when (p_now at time zone p_zone)::time < time '23:00'
      then ((p_now at time zone p_zone)::date + time '23:00') at time zone p_zone
    else (((p_now at time zone p_zone)::date + 1) + time '23:00') at time zone p_zone
  end
$$;

create or replace function public.crm_broadcast_first_name(p_name text) returns text
  language sql immutable set search_path = '' as $$
  select case
    when p_name is null or btrim(p_name) = '' then null
    when char_length(regexp_replace(p_name, '[^0-9٠-٩۰-۹]', '', 'g')) >= 7 then null
    else split_part(regexp_replace(btrim(p_name), '\s+', ' ', 'g'), ' ', 1)
  end
$$;

create or replace function public.crm_broadcast_values(p_params jsonb, p_name text)
  returns jsonb
  language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.key, case e.value ->> 'source'
      when 'first_name' then coalesce(public.crm_broadcast_first_name(p_name),
        e.value ->> 'fallback')
      else e.value ->> 'value' end), '{}'::jsonb)
  from jsonb_each(coalesce(p_params, '{}'::jsonb)) e
$$;

create or replace function public.crm_broadcast_view_filter(p_view uuid) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare
  f jsonb;
begin
  select v.filters into f from public.contact_views v where v.id = p_view;
  if f is null or coalesce(f ->> 'view', 'all') not in ('all', 'leads', 'guardians')
    or nullif(f ->> 'q', '') is not null or f ->> 'channel' is not null
    or f ->> 'owner' is not null or ((f ->> 'field') is null) <> ((f ->> 'value') is null) then
    raise exception 'view_not_usable' using errcode = '22023';
  end if;
  return jsonb_build_object(
    'kind', 'filter',
    'contact_view', coalesce(f ->> 'view', 'all'),
    'tags_any', case when f ? 'tag' then jsonb_build_array(f -> 'tag') else '[]'::jsonb end,
    'tags_all', '[]'::jsonb,
    'tags_none', '[]'::jsonb,
    'field', case when f ? 'field'
      then jsonb_build_object('field_id', f -> 'field', 'value', f -> 'value') end,
    'stages', case when f ? 'stage' then jsonb_build_array(f -> 'stage') else '[]'::jsonb end);
end $$;

create or replace function public.crm_broadcast_audience(
  p_rules jsonb, p_include jsonb, p_only uuid[]
) returns table (contact_id uuid, external_id text, reason text)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_src jsonb := p_rules;
  v_kind text := p_rules ->> 'kind';
  v_families boolean := coalesce((p_include ->> 'families')::boolean, false);
  v_never boolean := coalesce((p_include ->> 'never_wrote')::boolean, false);
  v_people uuid[];
  v_any uuid[];
  v_all uuid[];
  v_none uuid[];
  v_stages text[];
  v_field uuid;
  v_value text;
  v_view text;
  v_group text;
begin
  if v_kind = 'view' then
    v_src := public.crm_broadcast_view_filter((p_rules ->> 'view_id')::uuid);
    v_kind := 'filter';
  end if;
  if v_kind is null or v_kind not in ('filter', 'people', 'group') then
    raise exception 'crm_broadcast_audience: unknown source %', v_kind using errcode = '22023';
  end if;
  v_people := array(select jsonb_array_elements_text(
    coalesce(v_src -> 'contact_ids', '[]'::jsonb))::uuid);
  v_any := array(select jsonb_array_elements_text(coalesce(v_src -> 'tags_any', '[]'))::uuid);
  v_all := array(select jsonb_array_elements_text(coalesce(v_src -> 'tags_all', '[]'))::uuid);
  v_none := array(select jsonb_array_elements_text(coalesce(v_src -> 'tags_none', '[]'))::uuid);
  v_stages := array(select jsonb_array_elements_text(coalesce(v_src -> 'stages', '[]')));
  v_field := (v_src -> 'field' ->> 'field_id')::uuid;
  v_value := v_src -> 'field' ->> 'value';
  v_view := coalesce(v_src ->> 'contact_view', 'all');
  v_group := v_src ->> 'group';
  if v_kind = 'group' and (v_group is null or v_group not in
    ('package_finished', 'trial_attended', 'will_subscribe', 'never_answered')) then
    raise exception 'crm_broadcast_audience: unknown group %', v_group using errcode = '22023';
  end if;
  return query
  with src as (
    select k.id, k.lead_id, k.guardian_id, k.display_name
    from public.contacts k
    left join public.leads l on l.id = k.lead_id
    where k.emptied_at is null and k.teacher_id is null
      and (k.lead_id is not null or k.guardian_id is not null)
      and (v_families or k.guardian_id is null)
      and (p_only is null or k.id = any (p_only))
      and (v_kind <> 'people' or k.id = any (v_people))
      and (v_kind <> 'filter' or (
        (v_view <> 'leads' or (k.lead_id is not null and k.guardian_id is null))
        and (v_view <> 'guardians' or k.guardian_id is not null)
        and (cardinality(v_any) = 0 or exists (select 1 from public.contact_tags t
          where t.contact_id = k.id and t.tag_id = any (v_any)))
        and (cardinality(v_all) = 0 or (select count(distinct t.tag_id)
          from public.contact_tags t where t.contact_id = k.id and t.tag_id = any (v_all))
          = cardinality(v_all))
        and not exists (select 1 from public.contact_tags t
          where t.contact_id = k.id and t.tag_id = any (v_none))
        and (v_field is null or exists (select 1 from public.contact_field_values f
          where f.contact_id = k.id and f.field_id = v_field and f.value = v_value))
        and (cardinality(v_stages) = 0 or coalesce(
          (select 'student:' || s.status from public.students s
            where s.guardian_id = k.guardian_id
            order by array_position(array['active', 'pending_renewal', 'trial',
              'pending_subscription', 'new', 'paused', 'expired', 'churned'], s.status::text),
              s.created_at limit 1),
          'lead:' || l.status) = any (v_stages))))
      and (v_kind <> 'group' or (
        (v_group = 'package_finished' and exists (select 1 from public.students s
          where s.guardian_id = k.guardian_id
            and s.status::text in ('pending_renewal', 'expired', 'churned')))
        or (v_group = 'trial_attended' and exists (select 1 from public.students s
          join public.lesson_students ls on ls.student_id = s.id
          join public.lessons ln on ln.id = ls.lesson_id
          left join public.schedule_rules r on r.id = ln.rule_id
          where s.guardian_id = k.guardian_id
            and (r.package::text = 'trial' or (ln.rule_id is null and not ln.instant
              and ln.makeup_of_id is null and not ls.chargeable))
            and ln.status::text in ('completed', 'late')
            and coalesce(ls.attendance::text, '') not in ('absent', 'excused')))
        or (v_group = 'will_subscribe' and (l.status::text in ('trial_booked', 'interested_no_slot')
          or exists (select 1 from public.students s where s.guardian_id = k.guardian_id
            and s.status::text = 'pending_subscription')))
        or (v_group = 'never_answered' and k.guardian_id is null
          and l.status::text in ('new', 'contacted', 'no_reply')
          and exists (select 1 from public.thread_summaries ts
            where ts.phone_e164::text = l.phone_e164::text and ts.last_direction::text = 'outbound'
              and ts.last_message_at < now() - interval '2 days')))))
  ),
  ids as (
    select s.id, s.guardian_id,
      coalesce(array_agg(i.external_id) filter (where i.external_id is not null), '{}') phones
    from src s
    left join public.contact_identities i on i.contact_id = s.id and i.channel = 'whatsapp'
    group by s.id, s.guardian_id
  ),
  addr as (
    select a.contact_id, a.external_id
    from public.crm_contact_address((select array_agg(x.id) from ids x)) a
  ),
  joined as (
    select x.id, x.guardian_id, x.phones, a.external_id as address,
      x.phones || coalesce(array[a.external_id], '{}') all_ids
    from ids x
    left join addr a on a.contact_id = x.id
  ),
  -- The never-members are matched on every address, the picked one included: a guardian's
  -- primary number often has no chat identity yet (docs/77-crm-campaigns-plan rule 2).
  members as (
    select x.id, x.address, x.all_ids
    from joined x
    where not exists (select 1 from public.teachers t where t.phone_e164::text = any (x.all_ids))
      and not exists (select 1 from public.profiles p where p.phone_e164 = any (x.all_ids)
        and p.role::text not in ('guardian', 'student') and p.disabled_at is null)
      and not exists (select 1 from public.job_applicants j
        left join public.leads jl on jl.id = j.from_lead_id
        where j.phone_e164 = any (x.all_ids) or jl.phone_e164::text = any (x.all_ids))
      and not exists (select 1 from public.wa_numbers w
        where w.display_phone_e164 = any (x.all_ids))
      and (x.guardian_id is not null or x.address is not null or not exists (
        select 1 from public.guardian_phones gp
        where gp.phone_e164::text = any (x.phones) and gp.student_id is not null))
  )
  select m.id, m.address,
    case
      when exists (select 1 from public.message_opt_outs o
        where o.channel = 'whatsapp' and o.external_id = any (m.all_ids)
          and o.topic = 'marketing' and o.ended_at is null) then 'stopped'
      when not v_never and not exists (select 1 from public.thread_summaries ts
        where ts.phone_e164::text = any (m.all_ids) and ts.last_inbound_at is not null)
        then 'never_wrote'
      when exists (select 1 from public.messages mg
        join public.message_templates mt on mt.key = mg.template_key
        where mg.phone_e164 = any (m.all_ids) and mg.direction = 'outbound'
          and mg.created_at > now() - interval '7 days'
          and mg.origin_kind in ('broadcast', 'automation')
          and mt.category = 'marketing'
          and (mg.status::text in ('queued', 'sent', 'delivered', 'read', 'sent_manually')
            or (mg.status::text = 'failed' and (mg.error_code in ('uncertain', 'crm_uncertain')
              or (mg.error_code = 'expired' and mg.attempts > 0))))) then 'recent_ad'
      when m.address is null then 'no_address'
      when exists (select 1 from public.messages mg
        where mg.phone_e164 = m.address and mg.direction = 'outbound'
          and mg.status::text = 'failed' and mg.error_code = '131026') then 'wrong_number'
    end
  from members m;
end $$;

create or replace function public.crm_broadcast_room(p_number uuid, p_zone text) returns int
  language sql stable security definer set search_path = '' as $$
  with n as (
    select w.id, w.is_default, w.purpose::text as purpose, coalesce(w.meta_daily_limit, 250) lim
    from public.wa_numbers w where w.id = p_number
  ),
  bounds as (
    select ((date_trunc('day', (now() at time zone p_zone) - interval '3 hours')
      + interval '3 hours') at time zone p_zone) as today
  ),
  rows as (
    select m.phone_e164, m.created_at from public.messages m, n, bounds b
    where m.number_id = n.id and m.direction = 'outbound'
      and m.created_at >= b.today - interval '14 days' and m.created_at < b.today
      and m.origin_kind is distinct from 'broadcast'
    union all
    select m.phone_e164, m.created_at from public.messages m, n, bounds b
    where n.is_default and m.number_id is null and m.direction = 'outbound'
      and coalesce(m.line::text, 'notifications') = n.purpose
      and m.created_at >= b.today - interval '14 days' and m.created_at < b.today
      and m.origin_kind is distinct from 'broadcast'
  ),
  days as (
    select ((r.created_at at time zone p_zone) - interval '3 hours')::date d,
      count(distinct r.phone_e164) c
    from rows r group by 1
  )
  select (n.lim - ceil(1.2 * coalesce((select max(c) from days), 0)))::int from n
$$;

create or replace function public.crm_broadcast_test(p_id uuid, p_viewer uuid) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  b public.crm_broadcasts;
  v_phone text;
  v_name text;
  v_zone text;
  v_id uuid;
  v_key text;
begin
  perform pg_advisory_xact_lock(852, 0);
  select * into b from public.crm_broadcasts where id = p_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  if b.sender_key is null or b.template_key is null then
    return jsonb_build_object('ok', false, 'code', 'template_not_ready');
  end if;
  if b.last_test_at is not null and b.last_test_at > now() - interval '60 seconds' then
    return jsonb_build_object('ok', false, 'code', 'test_too_soon');
  end if;
  select p.phone_e164, p.full_name into v_phone, v_name from public.profiles p
    where p.id = p_viewer and p.disabled_at is null;
  if v_phone is null or v_phone !~ '^\+[1-9][0-9]{7,14}$' then
    return jsonb_build_object('ok', false, 'code', 'no_phone');
  end if;
  v_zone := public.crm_safe_zone(null);
  v_key := 'broadcast:test:' || b.id || ':' || b.tests_sent;
  insert into public.messages (direction, status, channel, phone_e164, number_id, line,
    template_key, template_params, scheduled_for, expires_at, created_by, send_lane,
    origin_kind, origin_id, dedup_key)
  values ('outbound', 'queued', 'whatsapp', v_phone, b.sender_key, 'chat', b.template_key,
    public.crm_broadcast_values(b.params, v_name), now(),
    public.crm_broadcast_next_rest(now(), v_zone), null, 'slow', 'broadcast', b.id, v_key)
  on conflict (dedup_key) do nothing
  returning id into v_id;
  update public.crm_broadcasts
    set tests_sent = tests_sent + 1, last_test_at = now()
    where id = b.id;
  return jsonb_build_object('ok', true, 'message_id', v_id);
end $$;

revoke all on function public.crm_safe_zone(text) from public, anon, authenticated;
revoke all on function public.crm_broadcast_next_rest(timestamptz, text)
  from public, anon, authenticated;
revoke all on function public.crm_broadcast_first_name(text) from public, anon, authenticated;
revoke all on function public.crm_broadcast_values(jsonb, text) from public, anon, authenticated;
revoke all on function public.crm_broadcast_view_filter(uuid) from public, anon, authenticated;
revoke all on function public.crm_broadcast_audience(jsonb, jsonb, uuid[])
  from public, anon, authenticated;
revoke all on function public.crm_broadcast_room(uuid, text) from public, anon, authenticated;
revoke all on function public.crm_broadcast_test(uuid, uuid) from public, anon, authenticated;
grant execute on function public.crm_safe_zone(text) to service_role;
grant execute on function public.crm_broadcast_next_rest(timestamptz, text) to service_role;
grant execute on function public.crm_broadcast_first_name(text) to service_role;
grant execute on function public.crm_broadcast_values(jsonb, text) to service_role;
grant execute on function public.crm_broadcast_view_filter(uuid) to service_role;
grant execute on function public.crm_broadcast_audience(jsonb, jsonb, uuid[]) to service_role;
grant execute on function public.crm_broadcast_room(uuid, text) to service_role;
grant execute on function public.crm_broadcast_test(uuid, uuid) to service_role;
