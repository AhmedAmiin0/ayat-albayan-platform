-- Merging two contacts of one person (docs/77-crm-contacts-plan «Merging»), contacts.merge.
--   crm_contacts_merge(kept, merged, by) answers 'merged' or why not:
--     'same' (one id twice), 'not_found' (either is gone or emptied: a merge that lost a race),
--     'two_guardians' or 'two_teachers' (two families or two teachers, not duplicates).
--   In one transaction, first the per-phone advisory lock of the message path
--   (thread_summary_refresh, crm_inbox_status_follow, crm_contact_chat_ensure) for every
--   WhatsApp number of both, in the order hashtext(external_id), external_id as
--   thread_summary_refresh_all takes them, so a merge and an incoming message never collide (one
--   lock order: the phone's lock, then the chat row); then both rows locked in id order:
--     1. contact_merges gets who, when, the kept id, the merged contact's lead id and a jsonb
--        snapshot of the merged contact (its row, tags, values, handles and identities).
--     2. identities, chats (and so their notes), tags (union), field values (the kept contact's
--        value wins), handles, import rows and earlier merge history move to the kept contact.
--     3. a link (guardian, teacher, lead) the kept contact lacks moves to it; when both hold a
--        lead the kept one keeps its own, and neither lead row is changed or deleted.
--     4. the kept contact's name follows its official record, else its own, else the merged one's.
--     5. the merged row is removed (what is left of it goes with it), and contact.merged is told.
--   The next message keeps the person whole: crm_contact_ensure picks a contact by link, else by
--   the identity, which now points at the kept contact. crm_conversation_parity (migration
--   20261229000180) does not count the merged lead as a gap.
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_contacts_merge(uuid, uuid, uuid);
--   Merges already made stay; contact_merges.snapshot holds what each merged contact was.

set local lock_timeout = '5s';

create or replace function public.crm_contacts_merge(p_kept uuid, p_merged uuid, p_by uuid)
returns text
  language plpgsql volatile security definer set search_path = '' as $$
declare
  k public.contacts%rowtype;
  m public.contacts%rowtype;
  v_locked int;
  v_phone text;
begin
  if p_kept = p_merged then
    return 'same';
  end if;
  for v_phone in
    select d.x from (
      select distinct i.external_id as x from public.contact_identities i
      where i.contact_id in (p_kept, p_merged) and i.channel = 'whatsapp'
    ) d
    order by hashtext(d.x), d.x
  loop
    perform pg_advisory_xact_lock(850, hashtext(v_phone));
  end loop;
  select count(*) into v_locked from (
    select c.id from public.contacts c
    where c.id in (p_kept, p_merged) and c.emptied_at is null
    order by c.id for update
  ) l;
  if v_locked < 2 then
    return 'not_found';
  end if;
  select * into k from public.contacts c where c.id = p_kept;
  select * into m from public.contacts c where c.id = p_merged;
  if k.guardian_id is not null and m.guardian_id is not null then
    return 'two_guardians';
  end if;
  if k.teacher_id is not null and m.teacher_id is not null then
    return 'two_teachers';
  end if;
  insert into public.contact_merges (kept_id, merged_id, merged_lead_id, merged_by, snapshot)
  values (p_kept, p_merged, m.lead_id, p_by, jsonb_build_object(
    'contact', to_jsonb(m) - 'search_text',
    'tags', coalesce((select jsonb_agg(t.tag_id) from public.contact_tags t
      where t.contact_id = p_merged), '[]'),
    'values', coalesce((select jsonb_object_agg(v.field_id, v.value)
      from public.contact_field_values v where v.contact_id = p_merged), '{}'),
    'handles', coalesce((select jsonb_agg(jsonb_build_object('channel', h.channel,
      'handle', h.handle)) from public.contact_handles h where h.contact_id = p_merged), '[]'),
    'identities', coalesce((select jsonb_agg(jsonb_build_object('channel', i.channel,
      'external_id', i.external_id)) from public.contact_identities i
      where i.contact_id = p_merged), '[]')));
  update public.contact_identities i set contact_id = p_kept where i.contact_id = p_merged;
  update public.conversations c set contact_id = p_kept where c.contact_id = p_merged;
  insert into public.contact_tags (contact_id, tag_id, added_by, added_at)
    select p_kept, t.tag_id, t.added_by, t.added_at from public.contact_tags t
    where t.contact_id = p_merged
    on conflict (contact_id, tag_id) do nothing;
  insert into public.contact_field_values (contact_id, field_id, value, updated_by, updated_at)
    select p_kept, v.field_id, v.value, v.updated_by, v.updated_at
    from public.contact_field_values v where v.contact_id = p_merged
    on conflict (contact_id, field_id) do nothing;
  update public.contact_handles h set contact_id = p_kept where h.contact_id = p_merged;
  update public.contact_import_rows r set contact_id = p_kept where r.contact_id = p_merged;
  update public.contact_merges x set kept_id = p_kept
    where x.kept_id = p_merged and x.merged_id <> p_merged;
  update public.contacts c set lead_id = null, guardian_id = null, teacher_id = null
    where c.id = p_merged;
  update public.contacts c set
    guardian_id = coalesce(c.guardian_id, m.guardian_id),
    teacher_id = coalesce(c.teacher_id, m.teacher_id),
    lead_id = coalesce(c.lead_id, m.lead_id)
    where c.id = p_kept;
  update public.contacts c set display_name = coalesce(public.crm_contacts_official_name(c.id),
      c.display_name, m.display_name)
    where c.id = p_kept;
  delete from public.contacts c where c.id = p_merged;
  perform public.crm_contacts_tell('contact.merged', jsonb_build_object(
    'contact_id', p_kept, 'merged_id', p_merged, 'by_id', p_by), null);
  return 'merged';
end $$;

revoke all on function public.crm_contacts_merge(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.crm_contacts_merge(uuid, uuid, uuid) to service_role;
