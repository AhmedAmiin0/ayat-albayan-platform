-- The CSV import's writes (docs/77-crm-contacts-plan «Import»). The API parses, maps and checks
-- every row with the same pure code for the preview and the run, then hands each chunk here.
--   * crm_contacts_import_match(phones, handles): which of these already belong to a contact
--     (the preview's «موجودة مسبقًا» and the run's lookup are this one query).
--   * crm_contacts_import_apply(import, rows, by): one chunk. Each row is locked and applied only
--     while it is still 'pending', so a retry or a second click adds nothing twice. A row
--     matching a contact (its number, else one of its handles) follows the import's duplicate
--     rule: 'fill' completes what is missing, 'replace' replaces contact-owned values (name only
--     while no official record names the person, field values, the owner), 'skip' leaves it.
--     Otherwise a contact is made (crm_contacts_create: a closed chat row when there is a
--     number). Tags are added through crm_contacts_tag_one (contact.tag_added once per real add);
--     a note becomes an internal note on the contact's latest chat, by the importer, with no
--     mention and no bell. A chunk tells no per-row contact.updated (crm_contacts_tell's quiet
--     setting): the outbox stays free for other events and contact.import_finished refreshes
--     the lists. Nothing is sent and no lead, student or family is made.
--   * crm_contacts_import_finish(import): the count report from the rows, status 'finished', and
--     contact.import_finished once (its id is derived from the import's).
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_contacts_import_finish(uuid),
--     public.crm_contacts_import_apply(uuid, jsonb, uuid),
--     public.crm_contacts_import_match(text[], jsonb);

set local lock_timeout = '5s';

create or replace function public.crm_contacts_import_match(p_phones text[], p_handles jsonb)
returns table (key text, contact_id uuid)
  language sql stable security definer set search_path = '' as $$
  select 'phone:' || i.external_id, i.contact_id from public.contact_identities i
  where i.channel = 'whatsapp' and i.external_id = any (coalesce(p_phones, '{}'))
  union all
  select h.channel || ':' || h.handle, h.contact_id from public.contact_handles h
  join jsonb_to_recordset(coalesce(p_handles, '[]')) x (channel text, handle text)
    on h.channel::text = x.channel and h.handle = x.handle
$$;

create or replace function public.crm_contacts_import_apply(
  p_import uuid, p_rows jsonb, p_by uuid
) returns table (row_no int, state text, contact_id uuid)
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_rule text;
  r jsonb;
  h jsonb;
  f record;
  v_state text;
  v_contact uuid;
  v_no int;
  v_conv uuid;
begin
  perform set_config('crm_contacts.quiet_updates', 'on', true);
  select coalesce(ci.settings ->> 'rule', 'fill') into v_rule
    from public.contact_imports ci where ci.id = p_import;
  for r in select * from jsonb_array_elements(coalesce(p_rows, '[]')) limit 500 loop
    v_no := (r ->> 'row_no')::int;
    select cr.state into v_state from public.contact_import_rows cr
      where cr.import_id = p_import and cr.row_no = v_no for update;
    continue when v_state is distinct from 'pending';
    select i.contact_id into v_contact from public.contact_identities i
      where i.channel = 'whatsapp' and i.external_id = r ->> 'phone';
    if v_contact is null then
      select hh.contact_id into v_contact from public.contact_handles hh
        join jsonb_to_recordset(coalesce(r -> 'handles', '[]')) x (channel text, handle text)
          on hh.channel::text = x.channel and hh.handle = x.handle
        limit 1;
    end if;
    if v_contact is not null and v_rule = 'skip' then
      update public.contact_import_rows cr set state = 'skipped', reason = 'exists',
        contact_id = v_contact, done_at = now()
        where cr.import_id = p_import and cr.row_no = v_no;
      continue;
    end if;
    v_state := case when v_contact is null then 'created'
      when v_rule = 'replace' then 'replaced' else 'completed' end;
    if v_contact is null then
      v_contact := public.crm_contacts_create(r ->> 'name', r ->> 'phone', p_by,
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
    select c.id into v_conv from public.conversations c where c.contact_id = v_contact
      order by c.updated_at desc, c.id desc limit 1;
    insert into public.conversation_notes (conversation_id, author_id, body)
      select v_conv, p_by, left(r ->> 'note', 4000)
      where v_conv is not null and nullif(btrim(coalesce(r ->> 'note', '')), '') is not null;
    update public.contact_import_rows cr set state = v_state, contact_id = v_contact,
      done_at = now()
      where cr.import_id = p_import and cr.row_no = v_no;
  end loop;
  perform set_config('crm_contacts.quiet_updates', 'off', true);
  return query select cr.row_no, cr.state, cr.contact_id from public.contact_import_rows cr
    where cr.import_id = p_import
      and cr.row_no in (select (e ->> 'row_no')::int
        from jsonb_array_elements(coalesce(p_rows, '[]')) e);
end $$;

create or replace function public.crm_contacts_import_finish(p_import uuid) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_totals jsonb;
begin
  select jsonb_build_object(
      'rows', count(*),
      'created', count(*) filter (where r.state = 'created'),
      'completed', count(*) filter (where r.state = 'completed'),
      'replaced', count(*) filter (where r.state = 'replaced'),
      'skipped', count(*) filter (where r.state = 'skipped'),
      'invalid', count(*) filter (where r.state = 'invalid'),
      'pending', count(*) filter (where r.state = 'pending'))
    into v_totals
    from public.contact_import_rows r where r.import_id = p_import;
  update public.contact_imports ci set status = 'finished', totals = v_totals,
      finished_at = now()
    where ci.id = p_import and ci.status = 'running';
  if found then
    perform public.crm_contacts_tell('contact.import_finished',
      jsonb_build_object('import_id', p_import), md5('contact-import:' || p_import)::uuid);
  end if;
  return v_totals;
end $$;

revoke all on function public.crm_contacts_import_match(text[], jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_import_apply(uuid, jsonb, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_import_finish(uuid) from public, anon, authenticated;
grant execute on function public.crm_contacts_import_match(text[], jsonb) to service_role;
grant execute on function public.crm_contacts_import_apply(uuid, jsonb, uuid) to service_role;
grant execute on function public.crm_contacts_import_finish(uuid) to service_role;
