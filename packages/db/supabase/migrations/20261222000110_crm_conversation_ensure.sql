-- docs/77 §4: every WhatsApp message keeps a conversation, a contact and an identity, through the
-- path that keeps thread_summaries today (migrations 20261028000921 and 20261106001100).
--   1. crm_phone_links(phone): the records a phone resolves to. The guardian comes through
--      guardian_phones (second numbers included, migration 20261029000974), then the teacher, then
--      the lead. The name is the first match's.
--   2. crm_contact_ensure(phone): the person's contact. Chosen in this order: the contact holding
--      the guardian, else the teacher, else the lead, else the one the phone's identity points
--      at, else a new one. It gains every link the phone resolves to (a lead who became a guardian
--      keeps both; a link moves only from a contact with nothing above it), its name follows its
--      own highest link, and the identity moves to it.
--   3. crm_conversation_ensure(phone): the phone's WhatsApp conversation, made on first use.
--   4. messages_conversation_fill: BEFORE INSERT (and a phone change) sets conversation_id on the
--      row itself. An UPDATE after the insert would stamp updated_at and broadcast the chat again.
--   5. thread_summary_refresh = migration 20261106001100's body plus one call to
--      crm_conversation_ensure, so links follow the records each time a chat changes, under the
--      same per-phone advisory lock.
-- Never breaks a message write: a contact race (two numbers of one person, two transactions) is
-- retried once, then left for the parity check (warning only). Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   create or replace function public.thread_summary_refresh(text) … with migration
--     20261106001100_thread_summaries_activity.sql's body, verbatim;
--   drop trigger if exists messages_conversation_fill on public.messages;
--   drop function if exists public.messages_conversation_fill(),
--     public.crm_conversation_ensure(text), public.crm_contact_ensure(text),
--     public.crm_contact_link(uuid, text), public.crm_phone_links(text);

set local lock_timeout = '5s';

create or replace function public.crm_phone_links(p_phone text)
returns table (guardian_id uuid, teacher_id uuid, lead_id uuid, display_name text)
  language sql stable security definer set search_path = '' as $$
  select g.id, t.id, l.id, coalesce(g.name, t.display_name_ar, l.name)
  from (select 1) one
  left join public.guardian_phones gp on gp.phone_e164 = p_phone
  left join public.guardians g on g.id = gp.guardian_id
  left join public.teachers t on t.phone_e164 = p_phone
  left join public.leads l on l.phone_e164 = p_phone
$$;

-- Adds the phone's links to the contact and names it after its own highest link. A link held
-- by a contact with nothing above it (a lead-only contact made before the family existed) moves
-- here, so the person keeps every record on one contact.
create or replace function public.crm_contact_link(p_contact uuid, p_phone text) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  k record;
begin
  select * into k from public.crm_phone_links(p_phone);
  update public.contacts o set teacher_id = null
  where o.teacher_id = k.teacher_id and o.id <> p_contact and o.guardian_id is null
    and k.guardian_id is not null;
  update public.contacts o set lead_id = null
  where o.lead_id = k.lead_id and o.id <> p_contact and o.guardian_id is null
    and o.teacher_id is null and coalesce(k.guardian_id, k.teacher_id) is not null;
  update public.contacts c set
    guardian_id = coalesce(c.guardian_id, (select k.guardian_id where not exists
      (select 1 from public.contacts o where o.guardian_id = k.guardian_id))),
    teacher_id = coalesce(c.teacher_id, (select k.teacher_id where not exists
      (select 1 from public.contacts o where o.teacher_id = k.teacher_id))),
    lead_id = coalesce(c.lead_id, (select k.lead_id where not exists
      (select 1 from public.contacts o where o.lead_id = k.lead_id)))
  where c.id = p_contact
    and ((c.guardian_id is null and k.guardian_id is not null)
      or (c.teacher_id is null and k.teacher_id is not null)
      or (c.lead_id is null and k.lead_id is not null));
  update public.contacts c set display_name = n.name
  from (
    select coalesce(g.name, t.display_name_ar, l.name, x.display_name) as name
    from public.contacts x
    left join public.guardians g on g.id = x.guardian_id
    left join public.teachers t on t.id = x.teacher_id
    left join public.leads l on l.id = x.lead_id
    where x.id = p_contact
  ) n
  where c.id = p_contact and c.display_name is distinct from n.name;
end $$;

create or replace function public.crm_contact_ensure(p_phone text) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare
  k record;
  v_contact uuid;
begin
  select * into k from public.crm_phone_links(p_phone);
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
  return v_contact;
end $$;

create or replace function public.crm_conversation_ensure(p_phone text) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare
  v_contact uuid;
  v_id uuid;
begin
  if p_phone is null then
    return null;
  end if;
  for attempt in 1..2 loop
    begin
      v_contact := public.crm_contact_ensure(p_phone);
      exit;
    exception when unique_violation then
      if attempt = 2 then
        raise warning 'crm_conversation_ensure %: %', p_phone, sqlerrm;
      end if;
    end;
  end loop;
  insert into public.conversations as c (channel, external_id, contact_id)
  values ('whatsapp', p_phone, v_contact)
  on conflict (channel, external_id) do update set contact_id = excluded.contact_id
    where c.contact_id is distinct from excluded.contact_id and excluded.contact_id is not null
  returning id into v_id;
  if v_id is null then
    select c.id into v_id from public.conversations c
    where c.channel = 'whatsapp' and c.external_id = p_phone;
  end if;
  return v_id;
end $$;

create or replace function public.messages_conversation_fill() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.phone_e164 is not distinct from old.phone_e164 then
    return new;
  end if;
  new.conversation_id := coalesce(
    (select c.id from public.conversations c
      where c.channel = 'whatsapp' and c.external_id = new.phone_e164),
    public.crm_conversation_ensure(new.phone_e164));
  return new;
end $$;

revoke all on function public.crm_phone_links(text) from public, anon, authenticated;
revoke all on function public.crm_contact_link(uuid, text) from public, anon, authenticated;
revoke all on function public.crm_contact_ensure(text) from public, anon, authenticated;
revoke all on function public.crm_conversation_ensure(text) from public, anon, authenticated;
revoke all on function public.messages_conversation_fill() from public, anon, authenticated;
grant execute on function public.crm_phone_links(text) to service_role;

drop trigger if exists messages_conversation_fill on public.messages;
create trigger messages_conversation_fill before insert or update of phone_e164
  on public.messages for each row execute function public.messages_conversation_fill();

create or replace function public.thread_summary_refresh(p_phone text) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(850, hashtext(p_phone));
  insert into public.thread_summaries as s (phone_e164, last_message_id, last_direction, last_body,
    last_template_key, last_status, last_media_mime, last_message_at, last_inbound_at, unread_count,
    last_inbound_line, last_chat_inbound_at, last_notifications_inbound_at, last_family_read_at,
    last_activity_at)
  select p_phone, l.id, l.direction, l.body, l.template_key, l.status, l.media_mime, l.created_at,
    i.last_inbound_at, coalesce(i.unread_count, 0), i.last_inbound_line, i.last_chat_inbound_at,
    i.last_notifications_inbound_at, r.last_family_read_at,
    greatest(i.last_inbound_at, r.last_family_read_at)
  from (
    select m.id, m.direction, m.body, m.template_key, m.status, m.media_mime, m.created_at
    from public.messages m
    where m.phone_e164 = p_phone and not public.message_is_reaction(m.interactive_payload)
    order by m.created_at desc, m.id desc limit 1
  ) l
  cross join (
    select max(m.created_at) as last_inbound_at,
      (count(*) filter (where m.read_at is null
        and not public.message_is_reaction(m.interactive_payload)))::int as unread_count,
      (array_agg(m.line order by m.created_at desc, m.id desc))[1] as last_inbound_line,
      max(m.created_at) filter (where m.line = 'chat') as last_chat_inbound_at,
      max(m.created_at) filter (where m.line is distinct from 'chat' and m.line is distinct from 'calls')
        as last_notifications_inbound_at
    from public.messages m where m.phone_e164 = p_phone and m.direction = 'inbound'
  ) i
  cross join (
    select max(m.read_at) as last_family_read_at
    from public.messages m
    where m.phone_e164 = p_phone and m.direction = 'outbound' and m.read_at is not null
  ) r
  on conflict (phone_e164) do update set
    last_message_id = excluded.last_message_id, last_direction = excluded.last_direction,
    last_body = excluded.last_body, last_template_key = excluded.last_template_key,
    last_status = excluded.last_status, last_media_mime = excluded.last_media_mime,
    last_message_at = excluded.last_message_at, last_inbound_at = excluded.last_inbound_at,
    unread_count = excluded.unread_count, last_inbound_line = excluded.last_inbound_line,
    last_chat_inbound_at = excluded.last_chat_inbound_at,
    last_notifications_inbound_at = excluded.last_notifications_inbound_at,
    last_family_read_at = excluded.last_family_read_at,
    last_activity_at = excluded.last_activity_at, updated_at = now();
  if not found then
    delete from public.thread_summaries where phone_e164 = p_phone;
    return;
  end if;
  perform public.crm_conversation_ensure(p_phone);
end $$;
revoke all on function public.thread_summary_refresh(text) from public, anon, authenticated;
