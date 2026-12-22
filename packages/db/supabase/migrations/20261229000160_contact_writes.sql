-- The contacts writes (docs/77-crm-contacts-plan Task 2). Each write and its domain event commit in
-- one transaction (crm_contacts_tell, migration 20261229000120). The API checks the caller's key
-- and that the caller sees every id (crm_contacts_visible) before calling; these functions only
-- write. Contacts never write to guardians, students, teachers or leads.
--   * crm_contacts_tag_one(contact, tag, by): adds the tag; contact.tag_added only when the row
--     was really added, deduped by contact, tag and the time it was added (clock_timestamp, so
--     a tag removed and added again in one transaction is told again).
--   * crm_contacts_tag(contacts, tag, by) / crm_contacts_untag(…): the ids really changed.
--   * crm_contacts_set_value(contact, field, value, by): null clears it; contact.updated.
--   * crm_contacts_assign(contacts, assignee, by): every chat of each contact gets the assignee
--     (conversations.assignee_id; never leads.assigned_to), each move emits
--     conversation.assigned as the inbox does. p_only_unassigned (a claim) takes the chats with
--     no assignee, and skips the whole contact when any of its chats has another owner, so
--     taking a contact never splits it between two people (bulk and the import). A claim first
--     locks every chat of the contacts, in a statement of its own, so the «no other owner» test
--     of the update reads a snapshot taken after a concurrent claim committed: of two people
--     claiming at once the second waits, then sees the first owner and skips. The chats are
--     locked in thread_summary_refresh_all's order (hashtext of the phone, then the phone) and
--     for no key update, which two claims still take in turn but which never blocks the foreign
--     key check (for key share) of a message insert on those chats.
--   * crm_contacts_create(name, phone, by, assignee, handles): with a phone, the phone's contact
--     and a closed chat row (crm_contact_chat_ensure); without, a bare contact. The typed name is
--     kept only while no official record names the person. The handles (jsonb
--     [{channel, handle}], default none) are written in the same transaction.
--   * crm_contacts_rename(contact, name, by): the same rule.
--   * crm_contacts_add_handle(contact, channel, handle) / crm_contacts_remove_handle(…).
--   * crm_contacts_merge(kept, merged, by): 'merged', or why not: 'not_found', 'same',
--     'two_guardians', 'two_teachers'. Both rows are locked in id order, so of two merges at once
--     the second waits and then finds its row gone ('not_found'). contact_merges is written
--     before the merged row is removed.
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists
--     public.crm_contacts_remove_handle(uuid, public.conversation_channel, text),
--     public.crm_contacts_add_handle(uuid, public.conversation_channel, text),
--     public.crm_contacts_rename(uuid, text, uuid),
--     public.crm_contacts_create(text, text, uuid, uuid, jsonb),
--     public.crm_contacts_assign(uuid[], uuid, uuid, boolean),
--     public.crm_contacts_set_value(uuid, uuid, text, uuid),
--     public.crm_contacts_untag(uuid[], uuid, uuid), public.crm_contacts_tag(uuid[], uuid, uuid),
--     public.crm_contacts_tag_one(uuid, uuid, uuid), public.crm_contacts_official_name(uuid);

set local lock_timeout = '5s';

create or replace function public.crm_contacts_tag_one(p_contact uuid, p_tag uuid, p_by uuid)
returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_at timestamptz;
begin
  insert into public.contact_tags (contact_id, tag_id, added_by, added_at)
    values (p_contact, p_tag, p_by, clock_timestamp())
    on conflict (contact_id, tag_id) do nothing
    returning added_at into v_at;
  if v_at is null then
    return false;
  end if;
  perform public.crm_contacts_tell('contact.tag_added',
    jsonb_build_object('contact_id', p_contact, 'tag_id', p_tag),
    md5('contact-tag:' || p_contact || ':' || p_tag || ':' || extract(epoch from v_at))::uuid);
  return true;
end $$;

create or replace function public.crm_contacts_tag(p_contacts uuid[], p_tag uuid, p_by uuid)
returns setof uuid
  language sql volatile security definer set search_path = '' as $$
  select x from unnest(coalesce(p_contacts, '{}')) x
  where public.crm_contacts_tag_one(x, p_tag, p_by)
$$;

create or replace function public.crm_contacts_untag(p_contacts uuid[], p_tag uuid, p_by uuid)
returns setof uuid
  language plpgsql volatile security definer set search_path = '' as $$
declare
  r record;
begin
  for r in
    delete from public.contact_tags t
    where t.contact_id = any (coalesce(p_contacts, '{}')) and t.tag_id = p_tag
    returning t.contact_id
  loop
    perform public.crm_contacts_tell('contact.tag_removed', jsonb_build_object(
      'contact_id', r.contact_id, 'tag_id', p_tag, 'by_id', p_by), null);
    return next r.contact_id;
  end loop;
end $$;

create or replace function public.crm_contacts_set_value(
  p_contact uuid, p_field uuid, p_value text, p_by uuid
) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_value is null then
    delete from public.contact_field_values v
      where v.contact_id = p_contact and v.field_id = p_field;
  else
    insert into public.contact_field_values as v (contact_id, field_id, value, updated_by)
      values (p_contact, p_field, p_value, p_by)
      on conflict (contact_id, field_id) do update
        set value = excluded.value, updated_by = excluded.updated_by, updated_at = now()
        where v.value is distinct from excluded.value;
  end if;
  if not found then
    return false;
  end if;
  perform public.crm_contacts_tell('contact.updated',
    jsonb_build_object('contact_id', p_contact), null);
  return true;
end $$;

create or replace function public.crm_contacts_assign(
  p_contacts uuid[], p_assignee uuid, p_by uuid, p_only_unassigned boolean
) returns setof uuid
  language plpgsql volatile security definer set search_path = '' as $$
declare
  r record;
begin
  if p_only_unassigned then
    perform 1 from public.conversations c
      where c.contact_id = any (coalesce(p_contacts, '{}'))
      order by hashtext(c.external_id), c.external_id for no key update;
  end if;
  for r in
    update public.conversations c
      set assignee_id = p_assignee,
        assigned_at = case when p_assignee is null then null else now() end
      where c.contact_id = any (coalesce(p_contacts, '{}'))
        and c.assignee_id is distinct from p_assignee
        and (not p_only_unassigned or not exists (select 1 from public.conversations o
          where o.contact_id = c.contact_id and o.assignee_id is not null
            and o.assignee_id is distinct from p_assignee))
      returning c.id, c.contact_id
  loop
    perform public.crm_inbox_tell('conversation.assigned', jsonb_build_object(
      'conversation_id', r.id, 'assignee_id', p_assignee, 'by_id', p_by), null);
    return next r.contact_id;
  end loop;
end $$;

-- The name an official record gives the contact (guardian, then teacher, then lead), else null.
create or replace function public.crm_contacts_official_name(p_contact uuid) returns text
  language sql stable security definer set search_path = '' as $$
  select coalesce(g.name, t.display_name_ar, l.name)
  from public.contacts c
  left join public.guardians g on g.id = c.guardian_id
  left join public.teachers t on t.id = c.teacher_id
  left join public.leads l on l.id = c.lead_id
  where c.id = p_contact
$$;

create or replace function public.crm_contacts_rename(p_contact uuid, p_name text, p_by uuid)
returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.contacts c set display_name = nullif(btrim(p_name), '')
    where c.id = p_contact and c.emptied_at is null
      and public.crm_contacts_official_name(c.id) is null
      and c.display_name is distinct from nullif(btrim(p_name), '');
  if not found then
    return false;
  end if;
  perform public.crm_contacts_tell('contact.updated', jsonb_build_object(
    'contact_id', p_contact, 'by_id', p_by), null);
  return true;
end $$;

create or replace function public.crm_contacts_create(
  p_name text, p_phone text, p_by uuid, p_assignee uuid, p_handles jsonb default '[]'::jsonb
) returns uuid
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_contact uuid;
begin
  if p_phone is null then
    insert into public.contacts (display_name, created_by)
      values (nullif(btrim(p_name), ''), p_by) returning id into v_contact;
  else
    perform public.crm_contact_chat_ensure(p_phone, p_assignee);
    select i.contact_id into v_contact from public.contact_identities i
      where i.channel = 'whatsapp' and i.external_id = p_phone;
    update public.contacts c set created_by = coalesce(c.created_by, p_by),
      display_name = coalesce(c.display_name, nullif(btrim(p_name), ''))
      where c.id = v_contact;
  end if;
  -- A handle another contact holds raises contact_handles_channel_handle_key, so a lost race
  -- rolls the whole create back and leaves no empty contact.
  insert into public.contact_handles (contact_id, channel, handle)
    select distinct v_contact, h.channel, h.handle
    from jsonb_to_recordset(coalesce(p_handles, '[]'::jsonb))
      as h (channel public.conversation_channel, handle text);
  perform public.crm_contacts_tell('contact.updated', jsonb_build_object(
    'contact_id', v_contact, 'by_id', p_by), null);
  return v_contact;
end $$;

-- 'added', 'taken' (another contact holds the handle) or 'kept' (already this contact's).
create or replace function public.crm_contacts_add_handle(
  p_contact uuid, p_channel public.conversation_channel, p_handle text
) returns text
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_holder uuid;
begin
  insert into public.contact_handles (contact_id, channel, handle)
    values (p_contact, p_channel, p_handle)
    on conflict (channel, handle) do nothing;
  if found then
    perform public.crm_contacts_tell('contact.updated',
      jsonb_build_object('contact_id', p_contact), null);
    return 'added';
  end if;
  select h.contact_id into v_holder from public.contact_handles h
    where h.channel = p_channel and h.handle = p_handle;
  return case when v_holder = p_contact then 'kept' else 'taken' end;
end $$;

create or replace function public.crm_contacts_remove_handle(
  p_contact uuid, p_channel public.conversation_channel, p_handle text
) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  delete from public.contact_handles h
    where h.contact_id = p_contact and h.channel = p_channel and h.handle = p_handle;
  if not found then
    return false;
  end if;
  perform public.crm_contacts_tell('contact.updated',
    jsonb_build_object('contact_id', p_contact), null);
  return true;
end $$;

revoke all on function public.crm_contacts_tag_one(uuid, uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_tag(uuid[], uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_contacts_untag(uuid[], uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_set_value(uuid, uuid, text, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_assign(uuid[], uuid, uuid, boolean)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_official_name(uuid) from public, anon, authenticated;
revoke all on function public.crm_contacts_rename(uuid, text, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_create(text, text, uuid, uuid, jsonb)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_add_handle(uuid, public.conversation_channel, text)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_remove_handle(uuid, public.conversation_channel, text)
  from public, anon, authenticated;
grant execute on function public.crm_contacts_tag_one(uuid, uuid, uuid) to service_role;
grant execute on function public.crm_contacts_tag(uuid[], uuid, uuid) to service_role;
grant execute on function public.crm_contacts_untag(uuid[], uuid, uuid) to service_role;
grant execute on function public.crm_contacts_set_value(uuid, uuid, text, uuid) to service_role;
grant execute on function public.crm_contacts_assign(uuid[], uuid, uuid, boolean)
  to service_role;
grant execute on function public.crm_contacts_official_name(uuid) to service_role;
grant execute on function public.crm_contacts_rename(uuid, text, uuid) to service_role;
grant execute on function public.crm_contacts_create(text, text, uuid, uuid, jsonb)
  to service_role;
grant execute on function public.crm_contacts_add_handle(uuid, public.conversation_channel, text)
  to service_role;
grant execute on function
  public.crm_contacts_remove_handle(uuid, public.conversation_channel, text) to service_role;
