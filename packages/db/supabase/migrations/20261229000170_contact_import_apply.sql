-- The CSV import's writes (docs/77-crm-contacts-plan «Import», docs/77-crm-contacts-review 2.7,
-- 2.9-2.12). The API parses, maps and checks every row with the same pure code for the preview
-- and the run, then hands each chunk here.
--   * crm_contacts_import_teacher_only(contact, phone): the contact, else the phone's records,
--     is a teacher's alone (a teacher link, no guardian, no lead).
--   * crm_contacts_import_match(phones, handles, by): what the platform holds for these keys: the
--     contact (null for a teacher's or the academy's number no contact holds yet), whether it
--     has a WhatsApp number, whether the importer may not touch it (teacher-only, importer not
--     the admin), whether the number is one of the academy's own (wa_numbers.display_phone_e164,
--     refused for every importer) and whether any of the contact's chats has an owner (under
--     fill such a row takes no turn). The preview's summary and the run's turns are read from it
--     (draftFates in @ab/shared).
--   * crm_contacts_import_tags(names, by): the tag of each name, ignoring case and outer spaces:
--     an archived one is brought back, a missing one is made by the importer (no tags.manage).
--     A name another import makes at the same moment is skipped on conflict and read again.
--   * crm_contacts_import_apply(import, rows, by): one chunk. Each row is locked and applied only
--     while it is still 'pending', so a retry or a second click adds nothing twice. A row whose
--     number is one of the academy's own is invalid ('academy_number') for every importer, so the
--     invalid-rows download lists it with the other invalid rows and the preview counts it. The
--     row's contact is found by the rule draftFates follows: a known number decides; a handle
--     matches only when the row has no number or its holder has no WhatsApp number (the first such
--     handle in the row's order), and never when the number is a teacher's: the row's own number
--     decides even when no contact holds it yet, as the preview says. A teacher-only match is
--     skipped ('teacher_only') unless the importer is the admin. A new number on a contact that
--     holds only a handle is given to it under the per-phone lock (identity, then the chat row)
--     before the owner and the note. The import's duplicate rule then applies: 'fill' completes
--     what is missing, 'replace' replaces contact-owned values (name only while no official record
--     names the person, field values, the owner), 'skip' leaves it ('exists'). Otherwise a contact
--     is made (crm_contacts_create: a closed chat row when there is a number, none without). Tags
--     are added through crm_contacts_tag_one (contact.tag_added once per real add); a note becomes
--     an internal note on the contact's latest chat, by the importer, with no mention and no bell.
--     A row that ends with no chat keeps no note and is marked 'no_chat'. A chunk tells no per-row
--     contact.updated (crm_contacts_tell's quiet setting): the outbox stays free for other events
--     and contact.import_finished refreshes the lists. Nothing is sent and no lead, student or
--     family is made.
--   * crm_contacts_import_finish(import, status): the count report from the rows, the final
--     status ('finished' or 'failed') and contact.import_finished once per attempt: its id is
--     derived from the import's id and started_at, so a resumed run is told again. 'exists'
--     counts the known people the rule 'skip' left (skipped 'exists'), which the report counts as
--     existing, as the preview does.
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_contacts_import_finish(uuid, text),
--     public.crm_contacts_import_apply(uuid, jsonb, uuid),
--     public.crm_contacts_import_match(text[], jsonb, uuid),
--     public.crm_contacts_import_tags(text[], uuid),
--     public.crm_contacts_import_teacher_only(uuid, text);

set local lock_timeout = '5s';

create or replace function public.crm_contacts_import_teacher_only(p_contact uuid, p_phone text)
returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select c.teacher_id is not null and c.guardian_id is null and c.lead_id is null
      from public.contacts c where c.id = p_contact),
    (select k.teacher_id is not null and k.guardian_id is null and k.lead_id is null
      from public.crm_phone_links(p_phone) k where p_phone is not null),
    false)
$$;

create or replace function public.crm_contacts_import_match(
  p_phones text[], p_handles jsonb, p_by uuid
) returns table (
  key text, contact_id uuid, has_phone boolean, refused boolean, own_number boolean,
  has_owner boolean
)
  language sql stable security definer set search_path = '' as $$
  with me as (
    select coalesce((select s.base = 'admin' from public.crm_inbox_scope(p_by, null) s), false)
      as admin
  ),
  found as (
    select 'phone:' || x.phone as key, i.contact_id, x.phone
    from unnest(coalesce(p_phones, '{}')) x (phone)
    left join public.contact_identities i
      on i.channel = 'whatsapp' and i.external_id = x.phone
    where i.contact_id is not null
      or exists (select 1 from public.teachers t where t.phone_e164 = x.phone)
      or exists (select 1 from public.wa_numbers w where w.display_phone_e164 = x.phone)
    union all
    select h.channel || ':' || h.handle, h.contact_id, null
    from public.contact_handles h
    join jsonb_to_recordset(coalesce(p_handles, '[]')) x (channel text, handle text)
      on h.channel::text = x.channel and h.handle = x.handle
  )
  select f.key, f.contact_id,
    exists (select 1 from public.contact_identities i
      where i.contact_id = f.contact_id and i.channel = 'whatsapp'),
    not me.admin and public.crm_contacts_import_teacher_only(f.contact_id, f.phone),
    f.phone is not null
      and exists (select 1 from public.wa_numbers w where w.display_phone_e164 = f.phone),
    exists (select 1 from public.conversations c
      where c.contact_id = f.contact_id and c.assignee_id is not null)
  from found f cross join me
$$;

create or replace function public.crm_contacts_import_tags(p_names text[], p_by uuid)
returns table (name text, tag_id uuid)
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
begin
  insert into public.tags (name, created_by)
    select distinct on (lower(btrim(n))) btrim(n), p_by
    from unnest(coalesce(p_names, '{}')) n
    where char_length(btrim(n)) between 1 and 60
    order by lower(btrim(n)), n
    on conflict do nothing;
  update public.tags t set archived_at = null
    where t.archived_at is not null
      and lower(btrim(t.name)) = any (select lower(btrim(n)) from unnest(p_names) n);
  return query select n, t.id from unnest(coalesce(p_names, '{}')) n
    join public.tags t on lower(btrim(t.name)) = lower(btrim(n));
end $$;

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
    perform public.crm_contacts_tag_one(v_contact, t::uuid, p_by)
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

create or replace function public.crm_contacts_import_finish(p_import uuid, p_status text)
returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_totals jsonb;
  v_started timestamptz;
begin
  if p_status is null or p_status not in ('finished', 'failed') then
    raise exception 'crm_contacts_import_finish: status % is not final', p_status
      using errcode = '22023';
  end if;
  select jsonb_build_object(
      'rows', count(*),
      'created', count(*) filter (where r.state = 'created'),
      'completed', count(*) filter (where r.state = 'completed'),
      'replaced', count(*) filter (where r.state = 'replaced'),
      'skipped', count(*) filter (where r.state = 'skipped'),
      'invalid', count(*) filter (where r.state = 'invalid'),
      'pending', count(*) filter (where r.state = 'pending'),
      'no_phone', count(*) filter (where r.reason = 'no_chat'),
      'exists', count(*) filter (where r.state = 'skipped' and r.reason = 'exists'))
    into v_totals
    from public.contact_import_rows r where r.import_id = p_import;
  update public.contact_imports ci set status = p_status, totals = v_totals,
      finished_at = now()
    where ci.id = p_import and ci.status = 'running'
    returning ci.started_at into v_started;
  if found then
    perform public.crm_contacts_tell('contact.import_finished',
      jsonb_build_object('import_id', p_import),
      md5('contact-import:' || p_import || ':' || coalesce(v_started::text, ''))::uuid);
  end if;
  return v_totals;
end $$;

revoke all on function public.crm_contacts_import_teacher_only(uuid, text)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_import_match(text[], jsonb, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_import_tags(text[], uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_import_apply(uuid, jsonb, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_import_finish(uuid, text)
  from public, anon, authenticated;
grant execute on function public.crm_contacts_import_teacher_only(uuid, text) to service_role;
grant execute on function public.crm_contacts_import_match(text[], jsonb, uuid) to service_role;
grant execute on function public.crm_contacts_import_tags(text[], uuid) to service_role;
grant execute on function public.crm_contacts_import_apply(uuid, jsonb, uuid) to service_role;
grant execute on function public.crm_contacts_import_finish(uuid, text) to service_role;
