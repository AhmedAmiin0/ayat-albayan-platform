-- How a run starts (docs/77-crm-automations-plan rules 1-3, 8, 11, 17).
--   * crm_automations_on() / crm_api_on(): the section switches, read from settings (a missing
--     or non-boolean value is off).
--   * crm_automation_excluded(contact, families): rule 2. Never a teacher, a staff member (an
--     enabled profile whose role is not guardian or student), a job applicant, one of the
--     academy's own numbers, a student's own number, a contact without a WhatsApp number, a lead
--     whose follow-ups staff paused; a family only when the automation includes families.
--   * crm_contacts_tag_via(contact, tag, by, via, run): crm_contacts_tag_one with who added it
--     (rule 3); tag_one keeps its signature and writes 'person'. The event id is the same key
--     text through domain_event_id, so it is a valid uuid.
--   * crm_contacts_import_apply: its body from 20261229000170, verbatim, except that its tags are
--     written with via 'import' in the import's own transaction.
--   * crm_automation_start(kind, event key, contact, facts): one run per live version of an «on»
--     automation whose start matches, for a contact rule 2 lets in; an import's tag starts
--     nothing, an automation's tag starts at its run's depth + 1 and depth 4 starts nothing.
--     Inserts only (on conflict do nothing: the event key, the open run and the «once» row each
--     keep a second start out); it locks no automation row, so no start waits on a hot one (the
--     200-an-hour stop is the job's count). Off: writes nothing.
--   * crm_automation_on_message (migration 230) calls the «message» start.
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   restore crm_contacts_tag_one from 20261229000160_contact_writes.sql and
--   crm_contacts_import_apply from 20261229000170_contact_import_apply.sql, verbatim; then
--   drop function if exists public.crm_automation_start(text, text, uuid, jsonb),
--     public.crm_automation_matches(text, jsonb, jsonb),
--     public.crm_contacts_tag_via(uuid, uuid, uuid, text, uuid),
--     public.crm_automation_excluded(uuid, boolean), public.crm_api_on(),
--     public.crm_automations_on();

set local lock_timeout = '5s';

create or replace function public.crm_automations_on() returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.value = 'true'::jsonb from public.settings s
     where s.key = 'crm_automations_enabled' and jsonb_typeof(s.value) = 'boolean'
  ), false)
$$;

create or replace function public.crm_api_on() returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.value = 'true'::jsonb from public.settings s
     where s.key = 'crm_api_enabled' and jsonb_typeof(s.value) = 'boolean'
  ), false)
$$;

create or replace function public.crm_automation_excluded(p_contact uuid, p_families boolean)
returns boolean
  language sql stable security definer set search_path = '' as $$
  with c as (
    select k.id, k.teacher_id, k.guardian_id, k.lead_id,
      array(select i.external_id from public.contact_identities i
             where i.contact_id = k.id and i.channel = 'whatsapp') as phones
    from public.contacts k where k.id = p_contact
  )
  select coalesce((
    select c.teacher_id is not null
      or cardinality(c.phones) = 0
      or (c.guardian_id is not null and not p_families)
      or exists (select 1 from public.leads l where l.id = c.lead_id and l.follow_up_paused)
      or exists (select 1 from public.teachers t where t.phone_e164 = any (c.phones))
      or exists (select 1 from public.profiles p
                  where p.phone_e164 = any (c.phones) and p.disabled_at is null
                    and p.role not in ('guardian', 'student'))
      or exists (select 1 from public.job_applicants j where j.phone_e164 = any (c.phones))
      or exists (select 1 from public.job_applicants j join public.leads l on l.id = j.from_lead_id
                  where l.phone_e164 = any (c.phones))
      or exists (select 1 from public.wa_numbers w where w.display_phone_e164 = any (c.phones))
      or exists (select 1 from public.guardian_phones g
                  where g.phone_e164 = any (c.phones) and g.student_id is not null)
    from c
  ), true)
$$;

create or replace function public.crm_contacts_tag_via(
  p_contact uuid, p_tag uuid, p_by uuid, p_via text, p_run uuid
) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_at timestamptz;
begin
  insert into public.contact_tags (contact_id, tag_id, added_by, added_at, via, via_run)
    values (p_contact, p_tag, p_by, clock_timestamp(), p_via, p_run)
    on conflict (contact_id, tag_id) do nothing
    returning added_at into v_at;
  if v_at is null then
    return false;
  end if;
  perform public.crm_contacts_tell('contact.tag_added',
    jsonb_build_object('contact_id', p_contact, 'tag_id', p_tag),
    public.domain_event_id(
      'contact-tag:' || p_contact || ':' || p_tag || ':' || extract(epoch from v_at)));
  return true;
end $$;

create or replace function public.crm_contacts_tag_one(p_contact uuid, p_tag uuid, p_by uuid)
returns boolean
  language sql volatile security definer set search_path = '' as $$
  select public.crm_contacts_tag_via(p_contact, p_tag, p_by, 'person', null)
$$;

create or replace function public.crm_contacts_import_apply(
  p_import uuid, p_rows jsonb, p_by uuid
) returns table (row_no int, state text, contact_id uuid)
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_rule text;
  v_admin boolean;
  r jsonb;
  h jsonb;
  f record;
  v_state text;
  v_contact uuid;
  v_no int;
  v_conv uuid;
  v_phone text;
begin
  perform set_config('crm_contacts.quiet_updates', 'on', true);
  select coalesce(ci.settings ->> 'rule', 'fill') into v_rule
    from public.contact_imports ci where ci.id = p_import;
  v_admin := coalesce((select s.base = 'admin' from public.crm_inbox_scope(p_by, null) s), false);
  for r in select * from jsonb_array_elements(coalesce(p_rows, '[]')) limit 500 loop
    v_no := (r ->> 'row_no')::int;
    v_phone := nullif(r ->> 'phone', '');
    select cr.state into v_state from public.contact_import_rows cr
      where cr.import_id = p_import and cr.row_no = v_no for update;
    continue when v_state is distinct from 'pending';
    if exists (select 1 from public.wa_numbers w where w.display_phone_e164 = v_phone) then
      update public.contact_import_rows cr set state = 'invalid', reason = 'academy_number',
        done_at = now()
        where cr.import_id = p_import and cr.row_no = v_no;
      continue;
    end if;
    -- A known number decides, a teacher's too; a handle only for a row with no number or a
    -- holder with none.
    select i.contact_id into v_contact from public.contact_identities i
      where i.channel = 'whatsapp' and i.external_id = v_phone;
    if v_contact is null and not exists (select 1 from public.teachers t
        where t.phone_e164 = v_phone) then
      select hh.contact_id into v_contact
        from jsonb_array_elements(coalesce(r -> 'handles', '[]')) with ordinality x (e, n)
        join public.contact_handles hh
          on hh.channel::text = x.e ->> 'channel' and hh.handle = x.e ->> 'handle'
        where v_phone is null or not exists (select 1 from public.contact_identities i
          where i.contact_id = hh.contact_id and i.channel = 'whatsapp')
        order by x.n limit 1;
    end if;
    if not v_admin and public.crm_contacts_import_teacher_only(v_contact, v_phone) then
      update public.contact_import_rows cr set state = 'skipped', reason = 'teacher_only',
        done_at = now()
        where cr.import_id = p_import and cr.row_no = v_no;
      continue;
    end if;
    if v_contact is not null and v_rule = 'skip' then
      update public.contact_import_rows cr set state = 'skipped', reason = 'exists',
        contact_id = v_contact, done_at = now()
        where cr.import_id = p_import and cr.row_no = v_no;
      continue;
    end if;
    -- A handle-only contact gets the row's new number: identity, then its chat row.
    if v_contact is not null and v_phone is not null and not exists (
        select 1 from public.contact_identities i
        where i.channel = 'whatsapp' and i.external_id = v_phone) then
      perform pg_advisory_xact_lock(850, hashtext(v_phone));
      insert into public.contact_identities (contact_id, channel, external_id)
        values (v_contact, 'whatsapp', v_phone)
        on conflict (channel, external_id) do nothing;
      perform public.crm_contact_chat_ensure(v_phone, null);
      select i.contact_id into v_contact from public.contact_identities i
        where i.channel = 'whatsapp' and i.external_id = v_phone;
    end if;
    v_state := case when v_contact is null then 'created'
      when v_rule = 'replace' then 'replaced' else 'completed' end;
    if v_contact is null then
      v_contact := public.crm_contacts_create(r ->> 'name', v_phone, p_by,
        (r ->> 'owner')::uuid);
    elsif v_rule = 'replace' then
      perform public.crm_contacts_rename(v_contact, r ->> 'name', p_by)
        where nullif(btrim(coalesce(r ->> 'name', '')), '') is not null;
      perform public.crm_contacts_assign(array[v_contact], (r ->> 'owner')::uuid, p_by, false)
        where r ->> 'owner' is not null;
    else
      update public.contacts c set display_name = nullif(btrim(r ->> 'name'), '')
        where c.id = v_contact and c.display_name is null
          and public.crm_contacts_official_name(c.id) is null;
      perform public.crm_contacts_assign(array[v_contact], (r ->> 'owner')::uuid, p_by, true)
        where r ->> 'owner' is not null;
    end if;
    for h in select * from jsonb_array_elements(coalesce(r -> 'handles', '[]')) loop
      perform public.crm_contacts_add_handle(v_contact,
        (h ->> 'channel')::public.conversation_channel, h ->> 'handle');
    end loop;
    for f in select * from jsonb_each_text(coalesce(r -> 'values', '{}')) loop
      if v_state = 'replaced' then
        perform public.crm_contacts_set_value(v_contact, f.key::uuid, f.value, p_by);
      else
        insert into public.contact_field_values (contact_id, field_id, value, updated_by)
          values (v_contact, f.key::uuid, f.value, p_by)
          on conflict (contact_id, field_id) do nothing;
      end if;
    end loop;
    perform public.crm_contacts_tag_via(v_contact, t::uuid, p_by, 'import', null)
      from jsonb_array_elements_text(coalesce(r -> 'tag_ids', '[]')) t;
    v_conv := null;
    select c.id into v_conv from public.conversations c where c.contact_id = v_contact
      order by c.updated_at desc, c.id desc limit 1;
    insert into public.conversation_notes (conversation_id, author_id, body)
      select v_conv, p_by, r ->> 'note'
      where v_conv is not null and nullif(btrim(coalesce(r ->> 'note', '')), '') is not null;
    update public.contact_import_rows cr set state = v_state, contact_id = v_contact,
      reason = case when v_conv is null then 'no_chat' end, done_at = now()
      where cr.import_id = p_import and cr.row_no = v_no;
  end loop;
  perform set_config('crm_contacts.quiet_updates', 'off', true);
  return query select cr.row_no, cr.state, cr.contact_id from public.contact_import_rows cr
    where cr.import_id = p_import
      and cr.row_no in (select (e ->> 'row_no')::int
        from jsonb_array_elements(coalesce(p_rows, '[]')) e);
end $$;

create or replace function public.crm_automation_matches(
  p_kind text, p_trigger jsonb, p_facts jsonb
) returns boolean
  language sql immutable set search_path = '' as $$
  select case p_kind
    when 'tag_added' then p_trigger ->> 'tag_id' = p_facts ->> 'tag_id'
    when 'stage_changed' then p_trigger ->> 'to' = p_facts ->> 'to'
    when 'message' then case p_trigger #>> '{match,kind}'
      when 'any' then true
      when 'first_ever' then coalesce((p_facts ->> 'first_ever')::boolean, false)
      when 'has_word' then exists (
        select 1 from jsonb_array_elements_text(p_trigger #> '{match,words}') w
        where pg_catalog.strpos(pg_catalog.lower(coalesce(p_facts ->> 'text', '')),
          pg_catalog.lower(pg_catalog.btrim(w))) > 0)
      else false end
    else false
  end
$$;

create or replace function public.crm_automation_start(
  p_kind text, p_event_key text, p_contact uuid, p_facts jsonb
) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_depth int := 1;
  v_cause uuid;
  v_via text;
  v_n int;
  v_none constant jsonb := jsonb_build_object('started', 0);
begin
  if not public.crm_automations_on() then
    return v_none;
  end if;
  if p_kind = 'tag_added' then
    select t.via, t.via_run into v_via, v_cause from public.contact_tags t
     where t.contact_id = p_contact and t.tag_id = (p_facts ->> 'tag_id')::uuid;
    if v_via is null or v_via = 'import' then
      return v_none;
    end if;
    if v_via = 'automation' then
      select r.depth + 1 into v_depth from public.crm_automation_runs r where r.id = v_cause;
      v_depth := coalesce(v_depth, 2);
    end if;
    if v_depth > 3 then
      return v_none;
    end if;
  end if;
  insert into public.crm_automation_runs (automation_id, version_id, contact_id, event_key,
    next_step, due_at, depth, cause_run_id, once)
  select a.id, v.id, p_contact, p_event_key, v.steps -> 0 ->> 'key', now(), v_depth, v_cause,
    a.once
  from public.crm_automations a
  join public.crm_automation_versions v on v.id = a.live_version
  where a.state = 'on' and v.trigger_kind = p_kind
    and public.crm_automation_matches(p_kind, v.trigger, p_facts)
    and not public.crm_automation_excluded(p_contact, a.include_families)
  on conflict do nothing;
  get diagnostics v_n = row_count;
  return jsonb_build_object('started', v_n);
end $$;

revoke all on function public.crm_automations_on() from public, anon, authenticated;
revoke all on function public.crm_api_on() from public, anon, authenticated;
revoke all on function public.crm_automation_excluded(uuid, boolean)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_tag_via(uuid, uuid, uuid, text, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_tag_one(uuid, uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_import_apply(uuid, jsonb, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_automation_matches(text, jsonb, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_automation_start(text, text, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.crm_automations_on() to service_role;
grant execute on function public.crm_api_on() to service_role;
grant execute on function public.crm_automation_excluded(uuid, boolean) to service_role;
grant execute on function public.crm_contacts_tag_via(uuid, uuid, uuid, text, uuid)
  to service_role;
grant execute on function public.crm_contacts_tag_one(uuid, uuid, uuid) to service_role;
grant execute on function public.crm_contacts_import_apply(uuid, jsonb, uuid) to service_role;
grant execute on function public.crm_automation_matches(text, jsonb, jsonb) to service_role;
grant execute on function public.crm_automation_start(text, text, uuid, jsonb) to service_role;
