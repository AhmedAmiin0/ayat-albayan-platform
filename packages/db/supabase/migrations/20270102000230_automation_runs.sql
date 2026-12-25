-- Running the steps (docs/77-crm-automations-plan rules 7-17).
--   * crm_automation_claim(limit, now): due waiting runs and working runs whose 2-minute lease
--     ran out, for update skip locked; each claim bumps version, so a worker that lost its lease
--     cannot advance the run (crm_automation_advance compares the version).
--   * crm_automation_facts(runs, day start): one read of all a pass needs per run.
--   * crm_automation_advance(run, version, step): the step row and the run in one transaction;
--     false when the run moved on, ended or was claimed again. A step key is done once.
--   * crm_automation_tag(run, version, tag, op, step): the tag (via 'automation', its run) or the
--     removal by the profile that switched the automation on, and the advance, in one
--     transaction. A tag that no longer exists is left alone.
--   * crm_automation_end(contact, reason, before, actor): ends the contact's open runs started
--     before `before`; audited when a staff member
--     stops them for one client.
--   * crm_automation_may(actor): automation.manage, never on a teacher-based role (rule 15); the
--     admin role holds every key (crm_inbox_holds).
--   * crm_automation_create / _save / _publish / _set / _test: the editor's writes, each checking
--     the actor's right again; publish writes a frozen version; set compares state and version.
--     Leaving «on» ends the open runs ('turned_off').
--   * crm_automation_halt(automation, reason): the job's own stop (200 starts an hour, actor
--     gone); true only for the call that stopped it, so the bell rings once.
--   * crm_automation_off_all(reason): the section is off: every «on» automation off, every open
--     run ended.
--   * crm_automation_merge(kept, merged): moves the merged contact's runs; a run the kept contact
--     already has open ends 'merged'; a «once» row that clashes stays behind.
--   * crm_automation_starts(since): the job's count of starts. crm_automation_section_flipped(since):
--     whether the section was switched off since, even if it is on again now.
--   * crm_automation_on_message(message): see 220; ends 'replied', then the message start.
-- Locks: only _set, _halt and _off_all lock automation rows (for no key update, so a run insert's
-- key-share check never waits on them), then their runs; every other
-- function locks runs only, in id order. Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback and the rollback of 240):
--   drop function if exists public.crm_automation_on_message(uuid),
--     public.crm_automation_section_flipped(timestamptz),
--     public.crm_automation_starts(timestamptz), public.crm_automation_merge(uuid, uuid),
--     public.crm_automation_off_all(text), public.crm_automation_halt(uuid, text),
--     public.crm_automation_test(uuid, uuid, uuid),
--     public.crm_automation_set(uuid, uuid, text, text, int, text),
--     public.crm_automation_publish(uuid, uuid, int, jsonb),
--     public.crm_automation_save(uuid, uuid, int, jsonb),
--     public.crm_automation_create(uuid, jsonb), public.crm_automation_may(uuid),
--     public.crm_automation_end(uuid, text, timestamptz, uuid),
--     public.crm_automation_end_runs(uuid, uuid, text, timestamptz),
--     public.crm_automation_assert_may(uuid), public.crm_automation_audit(uuid, uuid, text, jsonb),
--     public.crm_automation_tag(uuid, int, uuid, text, jsonb),
--     public.crm_automation_assign(uuid, int, jsonb, jsonb),
--     public.crm_automation_advance(uuid, int, jsonb),
--     public.crm_automation_facts(uuid[], timestamptz),
--     public.crm_automation_claim(int, timestamptz), public.crm_automation_tell(uuid);

set local lock_timeout = '5s';

create or replace function public.crm_automation_claim(p_limit int, p_now timestamptz)
returns table (run_id uuid, automation_id uuid, version_id uuid, contact_id uuid,
  next_step text, depth int, is_test boolean, started_at timestamptz, version int)
  language sql volatile security definer set search_path = '' as $$
  with picked as (
    select r.id from public.crm_automation_runs r
    where (r.state = 'waiting' and r.due_at <= p_now)
       or (r.state = 'working' and r.lease_until < now())
    order by coalesce(r.due_at, r.lease_until), r.id
    limit greatest(p_limit, 0)
    for update skip locked
  )
  update public.crm_automation_runs r
     set state = 'working', lease_until = now() + interval '2 minutes',
         version = r.version + 1, updated_at = now()
    from picked where r.id = picked.id
  returning r.id, r.automation_id, r.version_id, r.contact_id, r.next_step, r.depth,
    r.is_test, r.started_at, r.version
$$;

create or replace function public.crm_automation_facts(p_runs uuid[], p_day_start timestamptz)
returns table (run_id uuid, run_state text, automation_state text, include_families boolean,
  on_by uuid, on_by_active boolean, sender_key uuid, steps jsonb, contact_found boolean,
  tag_ids uuid[], fields jsonb, is_lead boolean, has_guardian boolean, lead_status text,
  follow_up_paused boolean, last_inbound_at timestamptz, staff_wrote boolean, stopped boolean,
  today_sent int, zone text, conversation_id uuid, display_name text)
  language sql stable security definer set search_path = '' as $$
  select r.id, r.state, a.state, a.include_families, a.on_by,
    exists (select 1 from public.profiles p where p.id = a.on_by and p.disabled_at is null),
    a.sender_key, v.steps, k.id is not null,
    array(select t.tag_id from public.contact_tags t where t.contact_id = r.contact_id),
    coalesce((select jsonb_object_agg(f.field_id, f.value) from public.contact_field_values f
               where f.contact_id = r.contact_id), '{}'::jsonb),
    k.lead_id is not null, k.guardian_id is not null, l.status::text,
    coalesce(l.follow_up_paused, false),
    (select max(m.created_at) from public.messages m
      where m.phone_e164 = any (ph.phones) and m.direction = 'inbound'
        and not public.message_is_reaction(m.interactive_payload)),
    exists (select 1 from public.messages m
             where m.phone_e164 = any (ph.phones) and m.direction = 'outbound'
               and m.created_by is not null and m.created_at > r.started_at),
    exists (select 1 from public.message_opt_outs o
             where o.channel = 'whatsapp' and o.external_id = any (ph.phones)
               and o.ended_at is null),
    (select count(*)::int from public.messages m
      where m.phone_e164 = any (ph.phones) and m.origin_kind = 'automation'
        and m.created_at >= p_day_start),
    coalesce(g.tz,
      (select z.name from pg_catalog.pg_timezone_names z where z.name = l.tz limit 1),
      (select s.value #>> '{}' from public.settings s where s.key = 'academy_timezone'),
      'Asia/Riyadh'),
    (select c.id from public.conversations c
      where c.contact_id = r.contact_id and c.channel = 'whatsapp'
      order by c.created_at desc limit 1),
    k.display_name
  from unnest(coalesce(p_runs, '{}')) x (id)
  join public.crm_automation_runs r on r.id = x.id
  join public.crm_automations a on a.id = r.automation_id
  join public.crm_automation_versions v on v.id = r.version_id
  left join public.contacts k on k.id = r.contact_id
  left join public.leads l on l.id = k.lead_id
  left join public.guardians g on g.id = k.guardian_id
  cross join lateral (
    select array(select i.external_id from public.contact_identities i
                  where i.contact_id = r.contact_id and i.channel = 'whatsapp') as phones
  ) ph
$$;

create or replace function public.crm_automation_advance(p_run uuid, p_version int, p_step jsonb)
returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_end text := p_step ->> 'end_reason';
  v_failed boolean := coalesce((p_step ->> 'failed')::boolean, false);
  v_next text := p_step ->> 'next_step';
begin
  update public.crm_automation_runs r
     set state = case when v_end is not null then 'ended' when v_failed then 'failed'
                      when v_next is null then 'done' else 'waiting' end,
         end_reason = v_end,
         next_step = case when v_end is null and not v_failed then v_next end,
         due_at = coalesce((p_step ->> 'due_at')::timestamptz, now()),
         lease_until = null, version = r.version + 1, updated_at = now()
   where r.id = p_run and r.version = p_version and r.state = 'working';
  if not found then
    return false;
  end if;
  if p_step ->> 'step_key' is not null then
    insert into public.crm_automation_steps (run_id, step_key, outcome, message_id)
      values (p_run, p_step ->> 'step_key', coalesce(p_step ->> 'outcome', 'done'),
        (p_step ->> 'message_id')::uuid)
      on conflict (run_id, step_key) do nothing;
  end if;
  return true;
end $$;

create or replace function public.crm_automation_tag(
  p_run uuid, p_version int, p_tag uuid, p_op text, p_step jsonb
) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_contact uuid;
  v_by uuid;
begin
  select r.contact_id, a.on_by into v_contact, v_by
    from public.crm_automation_runs r join public.crm_automations a on a.id = r.automation_id
   where r.id = p_run;
  if not public.crm_automation_advance(p_run, p_version, p_step) then
    return false;
  end if;
  if not exists (select 1 from public.tags t where t.id = p_tag) then
    return true;
  end if;
  if p_op = 'add' then
    perform public.crm_contacts_tag_via(v_contact, p_tag, v_by, 'automation', p_run);
  else
    perform public.crm_contacts_untag(array[v_contact], p_tag, v_by);
  end if;
  return true;
end $$;

-- The assignment and the advance in one transaction, the advance first: a worker that lost its
-- lease assigns nobody (rule 11).
create or replace function public.crm_automation_assign(
  p_run uuid, p_version int, p_assign jsonb, p_step jsonb
) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.crm_automation_advance(p_run, p_version, p_step) then
    return false;
  end if;
  perform public.crm_inbox_assign((p_assign ->> 'conversation_id')::uuid,
    (p_assign ->> 'profile_id')::uuid, (p_assign ->> 'by')::uuid);
  return true;
end $$;

-- Ends open runs of one contact, or of every contact when p_contact is null (section off).
create or replace function public.crm_automation_end_runs(
  p_contact uuid, p_automation uuid, p_reason text, p_before timestamptz
) returns int
  language sql volatile security definer set search_path = '' as $$
  with locked as (
    select r.id from public.crm_automation_runs r
    where r.state in ('waiting', 'working')
      and (p_contact is null or r.contact_id = p_contact)
      and (p_automation is null or r.automation_id = p_automation)
      and r.started_at < coalesce(p_before, 'infinity'::timestamptz)
    order by r.id
    for update
  ), ended as (
    update public.crm_automation_runs r
       set state = 'ended', end_reason = p_reason, next_step = null, lease_until = null,
           version = r.version + 1, updated_at = now()
      from locked where r.id = locked.id and r.state in ('waiting', 'working')
    returning r.id
  )
  select count(*)::int from ended
$$;

create or replace function public.crm_automation_end(
  p_contact uuid, p_reason text, p_before timestamptz, p_actor uuid
) returns int
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_n int := public.crm_automation_end_runs(p_contact, null, p_reason, p_before);
begin
  if p_actor is not null then
    insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
      values (p_actor, 'contacts', p_contact, 'automation_stop', null,
        jsonb_build_object('ended', v_n, 'reason', p_reason));
  end if;
  return v_n;
end $$;

create or replace function public.crm_automation_may(p_actor uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.base <> 'teacher' and public.crm_inbox_holds(s.role_id, 'automation.manage')
    from public.crm_inbox_scope(p_actor, null) s
  ), false)
$$;

create or replace function public.crm_automation_assert_may(p_actor uuid) returns void
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.crm_automation_may(p_actor) then
    raise exception 'automation.manage required' using errcode = '42501';
  end if;
end $$;

-- automation.updated, for listeners only; keyed by the automation's version.
create or replace function public.crm_automation_tell(p_id uuid) returns void
  language sql volatile security definer set search_path = '' as $$
  select public.enqueue_domain_event('automation.updated',
    jsonb_build_object('automation_id', p_id),
    public.domain_event_id('automation:' || p_id || ':'
      || (select a.version from public.crm_automations a where a.id = p_id)))
$$;

create or replace function public.crm_automation_audit(
  p_actor uuid, p_id uuid, p_action text, p_after jsonb
) returns void
  language sql volatile security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, entity, entity_id, action, after)
  select p_actor, 'crm_automations', p_id, p_action, p_after where p_actor is not null
$$;

create or replace function public.crm_automation_create(p_actor uuid, p_draft jsonb)
returns uuid
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  perform public.crm_automation_assert_may(p_actor);
  insert into public.crm_automations (name, draft, created_by)
    values (p_draft ->> 'name', p_draft, p_actor)
    returning id into v_id;
  perform public.crm_automation_audit(p_actor, v_id, 'automation_create', null);
  return v_id;
end $$;

-- 'ok', 'stale' (another save came first) or 'not_found'.
create or replace function public.crm_automation_save(
  p_id uuid, p_actor uuid, p_version int, p_draft jsonb
) returns text
  language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.crm_automation_assert_may(p_actor);
  update public.crm_automations a
     set draft = p_draft, name = p_draft ->> 'name', version = a.version + 1, updated_at = now()
   where a.id = p_id and a.version = p_version;
  if found then
    return 'ok';
  end if;
  return case when exists (select 1 from public.crm_automations a where a.id = p_id)
    then 'stale' else 'not_found' end;
end $$;

-- p_live: { trigger_kind, trigger, steps, once, include_families, sender_key }, checked by the
-- API's publishProblems before the call.
create or replace function public.crm_automation_publish(
  p_id uuid, p_actor uuid, p_version int, p_live jsonb
) returns text
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_no int;
  v_version uuid;
begin
  perform public.crm_automation_assert_may(p_actor);
  update public.crm_automations a set version = a.version + 1, updated_at = now()
   where a.id = p_id and a.version = p_version;
  if not found then
    return 'stale';
  end if;
  select coalesce(max(v.no), 0) + 1 into v_no
    from public.crm_automation_versions v where v.automation_id = p_id;
  insert into public.crm_automation_versions (automation_id, no, trigger_kind, trigger, steps,
      published_by)
    values (p_id, v_no, p_live ->> 'trigger_kind', p_live -> 'trigger', p_live -> 'steps',
      p_actor)
    returning id into v_version;
  update public.crm_automations a
     set live_version = v_version, once = (p_live ->> 'once')::boolean,
         include_families = (p_live ->> 'include_families')::boolean,
         sender_key = (p_live ->> 'sender_key')::uuid
   where a.id = p_id;
  perform public.crm_automation_audit(p_actor, p_id, 'automation_publish',
    jsonb_build_object('no', v_no));
  perform public.crm_automation_tell(p_id);
  return 'ok';
end $$;

-- 'ok', 'state_changed', 'no_version' or 'not_found'. Leaving «on» ends the open runs.
create or replace function public.crm_automation_set(
  p_id uuid, p_actor uuid, p_from text, p_to text, p_version int, p_reason text
) returns text
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v public.crm_automations%rowtype;
begin
  perform public.crm_automation_assert_may(p_actor);
  select * into v from public.crm_automations a where a.id = p_id for no key update;
  if not found then
    return 'not_found';
  end if;
  if v.state <> p_from or v.version <> p_version then
    return 'state_changed';
  end if;
  if p_to = 'on' and v.live_version is null then
    return 'no_version';
  end if;
  update public.crm_automations a
     set state = p_to, stop_reason = case when p_to = 'stopped' then p_reason end,
         on_by = case when p_to = 'on' then p_actor else a.on_by end,
         version = a.version + 1, updated_at = now()
   where a.id = p_id;
  if p_to <> 'on' then
    perform public.crm_automation_end_runs(null, p_id, 'turned_off', null);
  end if;
  perform public.crm_automation_audit(p_actor, p_id, 'automation_state',
    jsonb_build_object('from', p_from, 'to', p_to));
  perform public.crm_automation_tell(p_id);
  return 'ok';
end $$;

create or replace function public.crm_automation_halt(p_id uuid, p_reason text) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.crm_automations a
     set state = 'stopped', stop_reason = p_reason, version = a.version + 1, updated_at = now()
   where a.id = p_id and a.state = 'on';
  if not found then
    return false;
  end if;
  perform public.crm_automation_end_runs(null, p_id, 'turned_off', null);
  perform public.crm_automation_tell(p_id);
  return true;
end $$;

create or replace function public.crm_automation_off_all(p_reason text) returns int
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_n int;
begin
  with locked as (
    select a.id from public.crm_automations a where a.state = 'on' order by a.id for no key update
  )
  update public.crm_automations a
     set state = 'off', version = a.version + 1, updated_at = now()
    from locked where a.id = locked.id;
  get diagnostics v_n = row_count;
  perform public.crm_automation_end_runs(null, null, p_reason, null);
  return v_n;
end $$;

-- 'ok' with the run id, 'not_team', 'no_version', 'busy' (a run is open) or 'not_found'.
create or replace function public.crm_automation_test(p_id uuid, p_actor uuid, p_contact uuid)
returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_version uuid;
  v_run uuid;
begin
  perform public.crm_automation_assert_may(p_actor);
  select a.live_version into v_version from public.crm_automations a where a.id = p_id;
  if not found then
    return jsonb_build_object('result', 'not_found');
  end if;
  if not exists (
    select 1 from public.contact_identities i join public.profiles p on p.phone_e164 = i.external_id
    where i.contact_id = p_contact and i.channel = 'whatsapp' and p.disabled_at is null
      and p.role not in ('guardian', 'student')
  ) then
    return jsonb_build_object('result', 'not_team');
  end if;
  if v_version is null then
    return jsonb_build_object('result', 'no_version');
  end if;
  insert into public.crm_automation_runs (automation_id, version_id, contact_id, event_key,
      next_step, due_at, is_test, once)
    select p_id, v_version, p_contact, 'test:' || gen_random_uuid(), v.steps -> 0 ->> 'key',
      now(), true, false
    from public.crm_automation_versions v where v.id = v_version
    on conflict do nothing
    returning id into v_run;
  if v_run is null then
    return jsonb_build_object('result', 'busy');
  end if;
  perform public.crm_automation_audit(p_actor, p_id, 'automation_test',
    jsonb_build_object('contact_id', p_contact));
  return jsonb_build_object('result', 'ok', 'run_id', v_run);
end $$;

create or replace function public.crm_automation_merge(p_kept uuid, p_merged uuid) returns int
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_n int;
begin
  perform 1 from public.crm_automation_runs r
   where r.contact_id in (p_kept, p_merged) order by r.id for update;
  update public.crm_automation_runs m
     set state = 'ended', end_reason = 'merged', next_step = null, lease_until = null,
         version = m.version + 1, updated_at = now()
   where m.contact_id = p_merged and m.state in ('waiting', 'working')
     and exists (select 1 from public.crm_automation_runs k
                  where k.contact_id = p_kept and k.automation_id = m.automation_id
                    and (k.state in ('waiting', 'working')
                      or (k.once and not k.is_test and m.once and not m.is_test)));
  update public.crm_automation_runs m set contact_id = p_kept, updated_at = now()
   where m.contact_id = p_merged and m.end_reason is distinct from 'merged'
     and not exists (select 1 from public.crm_automation_runs k
                      where k.contact_id = p_kept and k.automation_id = m.automation_id
                        and ((k.state in ('waiting', 'working')
                              and m.state in ('waiting', 'working'))
                          or (k.once and not k.is_test and m.once and not m.is_test)));
  get diagnostics v_n = row_count;
  return v_n;
end $$;

create or replace function public.crm_automation_starts(p_since timestamptz)
returns table (automation_id uuid, starts int)
  language sql stable security definer set search_path = '' as $$
  select a.id, (select count(*)::int from public.crm_automation_runs r
                 where r.automation_id = a.id and r.started_at >= p_since and not r.is_test)
  from public.crm_automations a
$$;

create or replace function public.crm_automation_section_flipped(p_since timestamptz)
returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.audit_log l
    where l.entity = 'settings' and l.entity_id = '00000000-0000-0000-0000-000000000000'
      and l.at > p_since and l.action = 'crm_section'
      and l.after ->> 'section' = 'automations' and l.after ->> 'on' = 'false')
$$;

create or replace function public.crm_automation_on_message(p_message uuid) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_contact uuid;
  v_at timestamptz;
  v_body text;
  v_chat uuid;
  v_ended int;
  v_first boolean;
begin
  if not public.crm_automations_on() then
    return jsonb_build_object('started', 0, 'ended', 0);
  end if;
  select m.created_at, m.body, m.conversation_id, c.contact_id
    into v_at, v_body, v_chat, v_contact
    from public.messages m join public.conversations c on c.id = m.conversation_id
   where m.id = p_message and m.direction = 'inbound';
  if v_contact is null then
    return jsonb_build_object('started', 0, 'ended', 0);
  end if;
  v_ended := public.crm_automation_end_runs(v_contact, null, 'replied', v_at);
  v_first := not exists (
    select 1 from public.messages e
    where e.conversation_id = v_chat and e.direction = 'inbound' and e.created_at < v_at
      and not public.message_is_reaction(e.interactive_payload));
  return public.crm_automation_start('message', 'msg:' || p_message, v_contact,
      jsonb_build_object('text', coalesce(v_body, ''), 'first_ever', v_first))
    || jsonb_build_object('ended', v_ended);
end $$;

revoke all on function public.crm_automation_claim(int, timestamptz)
  from public, anon, authenticated;
revoke all on function public.crm_automation_facts(uuid[], timestamptz)
  from public, anon, authenticated;
revoke all on function public.crm_automation_advance(uuid, int, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_automation_assign(uuid, int, jsonb, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_automation_tag(uuid, int, uuid, text, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_automation_end_runs(uuid, uuid, text, timestamptz)
  from public, anon, authenticated;
revoke all on function public.crm_automation_end(uuid, text, timestamptz, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_automation_may(uuid) from public, anon, authenticated;
revoke all on function public.crm_automation_assert_may(uuid) from public, anon, authenticated;
revoke all on function public.crm_automation_tell(uuid) from public, anon, authenticated;
revoke all on function public.crm_automation_audit(uuid, uuid, text, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_automation_create(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.crm_automation_save(uuid, uuid, int, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_automation_publish(uuid, uuid, int, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_automation_set(uuid, uuid, text, text, int, text)
  from public, anon, authenticated;
revoke all on function public.crm_automation_halt(uuid, text) from public, anon, authenticated;
revoke all on function public.crm_automation_off_all(text) from public, anon, authenticated;
revoke all on function public.crm_automation_test(uuid, uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_automation_merge(uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_automation_starts(timestamptz) from public, anon, authenticated;
revoke all on function public.crm_automation_section_flipped(timestamptz)
  from public, anon, authenticated;
revoke all on function public.crm_automation_on_message(uuid) from public, anon, authenticated;
grant execute on function public.crm_automation_claim(int, timestamptz) to service_role;
grant execute on function public.crm_automation_facts(uuid[], timestamptz) to service_role;
grant execute on function public.crm_automation_advance(uuid, int, jsonb) to service_role;
grant execute on function public.crm_automation_assign(uuid, int, jsonb, jsonb) to service_role;
grant execute on function public.crm_automation_tag(uuid, int, uuid, text, jsonb) to service_role;
grant execute on function public.crm_automation_end_runs(uuid, uuid, text, timestamptz)
  to service_role;
grant execute on function public.crm_automation_end(uuid, text, timestamptz, uuid) to service_role;
grant execute on function public.crm_automation_may(uuid) to service_role;
grant execute on function public.crm_automation_assert_may(uuid) to service_role;
grant execute on function public.crm_automation_tell(uuid) to service_role;
grant execute on function public.crm_automation_audit(uuid, uuid, text, jsonb) to service_role;
grant execute on function public.crm_automation_create(uuid, jsonb) to service_role;
grant execute on function public.crm_automation_save(uuid, uuid, int, jsonb) to service_role;
grant execute on function public.crm_automation_publish(uuid, uuid, int, jsonb) to service_role;
grant execute on function public.crm_automation_set(uuid, uuid, text, text, int, text)
  to service_role;
grant execute on function public.crm_automation_halt(uuid, text) to service_role;
grant execute on function public.crm_automation_off_all(text) to service_role;
grant execute on function public.crm_automation_test(uuid, uuid, uuid) to service_role;
grant execute on function public.crm_automation_merge(uuid, uuid) to service_role;
grant execute on function public.crm_automation_starts(timestamptz) to service_role;
grant execute on function public.crm_automation_section_flipped(timestamptz) to service_role;
grant execute on function public.crm_automation_on_message(uuid) to service_role;
