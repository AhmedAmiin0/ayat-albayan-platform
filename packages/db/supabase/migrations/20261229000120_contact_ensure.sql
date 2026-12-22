-- Contacts follow a person when their phone moves (docs/77-crm-contacts-plan «Orphans»).
--   1. crm_contacts_tell(kind, payload, id): the outbox row (enqueue_domain_event, deduped by id)
--      and a broadcast of {kind, payload} (ids only) on the staff inbox topic, as crm_inbox_tell
--      does (migration 20261227000140), under its own event name.
--   2. crm_contact_absorb(old, new): when the old contact holds no identity and no link any more,
--      its tags (union), field values (the receiving contact's value wins), handles, chats (and so
--      their notes), merge history and import rows move to the new one, and the old one is marked
--      emptied_at: hidden from the list and the counts, never deleted. A contact that still holds
--      something is a person of its own and keeps everything. Never aborts the caller: a failure
--      is a warning and the parity check finds the gap.
--   3. crm_contact_ensure(phone) = migration 20261222000110's body, plus: the contact the
--      phone's identity pointed at before is remembered, and once the identity has moved,
--      crm_contact_absorb(that, the new one) runs. Every other line is kept.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   create or replace function public.crm_contact_ensure(text) … with migration
--     20261222000110_crm_conversation_ensure.sql's body, verbatim;
--   drop function if exists public.crm_contact_absorb(uuid, uuid),
--     public.crm_contacts_tell(text, jsonb, uuid);

set local lock_timeout = '5s';

create or replace function public.crm_contacts_tell(p_kind text, p_payload jsonb, p_id uuid)
returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(p_kind, p_payload, coalesce(p_id, gen_random_uuid()));
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(jsonb_build_object('kind', p_kind, 'payload', p_payload),
      'crm_contacts_changed', 'inbox:staff', true);
  end if;
end $$;

create or replace function public.crm_contact_absorb(p_old uuid, p_new uuid) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_old is null or p_new is null or p_old = p_new
    or exists (select 1 from public.contact_identities i where i.contact_id = p_old)
    or exists (select 1 from public.contacts c where c.id = p_old
      and (c.lead_id is not null or c.guardian_id is not null or c.teacher_id is not null)) then
    return false;
  end if;
  update public.contact_tags t set contact_id = p_new
    where t.contact_id = p_old
      and not exists (select 1 from public.contact_tags n
        where n.contact_id = p_new and n.tag_id = t.tag_id);
  update public.contact_field_values v set contact_id = p_new
    where v.contact_id = p_old
      and not exists (select 1 from public.contact_field_values n
        where n.contact_id = p_new and n.field_id = v.field_id);
  update public.contact_handles h set contact_id = p_new where h.contact_id = p_old;
  update public.conversations c set contact_id = p_new where c.contact_id = p_old;
  update public.contact_merges m set kept_id = p_new where m.kept_id = p_old;
  update public.contact_import_rows r set contact_id = p_new where r.contact_id = p_old;
  update public.contacts c set emptied_at = now() where c.id = p_old and c.emptied_at is null;
  perform public.crm_contacts_tell('contact.updated',
    jsonb_build_object('contact_id', p_new), null);
  return true;
exception when others then
  raise warning 'crm_contact_absorb % into %: % (%)', p_old, p_new, sqlerrm, sqlstate;
  return false;
end $$;

create or replace function public.crm_contact_ensure(p_phone text) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare
  k record;
  v_contact uuid;
  v_was uuid;
begin
  select * into k from public.crm_phone_links(p_phone);
  select i.contact_id into v_was from public.contact_identities i
  where i.channel = 'whatsapp' and i.external_id = p_phone;
  select c.id into v_contact from public.contacts c
  where c.guardian_id = k.guardian_id or c.teacher_id = k.teacher_id or c.lead_id = k.lead_id
  order by coalesce(c.guardian_id = k.guardian_id, false) desc,
    coalesce(c.teacher_id = k.teacher_id, false) desc
  limit 1;
  if v_contact is null then
    select i.contact_id into v_contact from public.contact_identities i
    where i.channel = 'whatsapp' and i.external_id = p_phone;
  end if;
  if v_contact is null then
    insert into public.contacts (display_name) values (k.display_name) returning id into v_contact;
  end if;
  perform public.crm_contact_link(v_contact, p_phone);
  insert into public.contact_identities as i (contact_id, channel, external_id)
  values (v_contact, 'whatsapp', p_phone)
  on conflict (channel, external_id) do update set contact_id = excluded.contact_id
    where i.contact_id is distinct from excluded.contact_id;
  if v_was is distinct from v_contact then
    perform public.crm_contact_absorb(v_was, v_contact);
  end if;
  return v_contact;
end $$;

revoke all on function public.crm_contacts_tell(text, jsonb, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contact_absorb(uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_contact_ensure(text) from public, anon, authenticated;
grant execute on function public.crm_contacts_tell(text, jsonb, uuid) to service_role;
