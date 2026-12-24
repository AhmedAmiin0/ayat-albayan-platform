-- Less work per status tick on messages (speed check, finding 3). Function bodies and one trigger
-- function only: no row is read or changed, no index or policy is touched.
--   1. thread_summary_recompute(phone): thread_summary_refresh's body from 20261222000110 without
--      its crm_conversation_ensure call; true when the phone still has a summary (a phone left
--      with no message loses its summary and gets no conversation pass, as before).
--      thread_summary_refresh(phone) = the recompute, then crm_conversation_ensure as before, so
--      every caller (insert, delete, the contact paths) keeps today's result.
--   2. thread_summaries_on_update (20261106001100's rules): an update that moves a row to another
--      phone refreshes both phones in full, as before. Any other change the summary shows only
--      recomputes the summary: the conversation and contact follow the records on every insert
--      (thread_summary_refresh), on a phone move (messages_conversation_fill) and on the records'
--      own writes (crm_contacts_record_follow, 20261229000130), and a tick changes none of them.
--      Known difference: a teacher row added for a phone that already chats (teachers have no
--      follow trigger) is linked by that phone's next message, no longer by its next tick.
--      A change of status alone (the sender's claim, sent, delivered, failed) recomputes only when
--      the row is the summary's last message (or the phone has none): no other column of the
--      summary reads a status. The check runs under the summary's per-phone advisory lock, taken
--      first for every phone in thread_summary_refresh_all's order (hashtext, then the phone), so a
--      concurrent delete of the newest row (which refreshes under the same lock) is waited for and
--      its new last message is the one compared.
-- SQL test: e2e/tests/messaging/thread-summary-ticks.sql.spec.ts compares the summary and the
-- conversation after every kind of write with a full thread_summary_refresh.
-- Idempotent.
--
-- MANUAL ROLLBACK:
--   create or replace function public.thread_summary_refresh(text) … with migration
--     20261222000110_crm_conversation_ensure.sql's body, verbatim;
--   create or replace function public.thread_summaries_on_update() … with migration
--     20261106001100_thread_summaries_activity.sql's body, verbatim;
--   drop function if exists public.thread_summary_recompute_all(text[]),
--     public.thread_summary_recompute(text);

set local lock_timeout = '5s';

create or replace function public.thread_summary_recompute(p_phone text) returns boolean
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
    return false;
  end if;
  return true;
end $$;

revoke all on function public.thread_summary_recompute(text) from public, anon, authenticated;

create or replace function public.thread_summary_refresh(p_phone text) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if public.thread_summary_recompute(p_phone) then
    perform public.crm_conversation_ensure(p_phone);
  end if;
end $$;
revoke all on function public.thread_summary_refresh(text) from public, anon, authenticated;

-- thread_summary_refresh_all's order and dedup (20261028000921), the summary only.
create or replace function public.thread_summary_recompute_all(p_phones text[]) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  p text;
begin
  for p in select d.x from (select distinct x from unnest(p_phones) as x where x is not null) d
    order by hashtext(d.x), d.x loop
    perform public.thread_summary_recompute(p);
  end loop;
end $$;
revoke all on function public.thread_summary_recompute_all(text[]) from public, anon, authenticated;

create or replace function public.thread_summaries_on_update() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  p text;
begin
  -- Every phone this statement may refresh, locked first in one ordered pass.
  for p in select d.x from (
      select distinct unnest(array[o.phone_e164::text, n.phone_e164::text]) as x
      from old_rows o join new_rows n on n.id = o.id
      where (o.phone_e164, o.direction, o.created_at) is distinct from (n.phone_e164, n.direction, n.created_at)
        or (n.direction = 'inbound' and (o.read_at, o.line) is distinct from (n.read_at, n.line))
        or (n.direction = 'outbound' and o.read_at is distinct from n.read_at)
        or (o.status, o.body, o.template_key, o.media_mime) is distinct from (n.status, n.body, n.template_key, n.media_mime)
        or public.message_is_reaction(o.interactive_payload)
          is distinct from public.message_is_reaction(n.interactive_payload)) d
    where d.x is not null
    order by hashtext(d.x), d.x loop
    perform pg_advisory_xact_lock(850, hashtext(p));
  end loop;
  -- A row moved to another phone: both phones in full (the conversation follows).
  perform public.thread_summary_refresh_all(array(
    select unnest(array[o.phone_e164::text, n.phone_e164::text])
    from old_rows o join new_rows n on n.id = o.id
    where o.phone_e164 is distinct from n.phone_e164));
  -- The rest: the summary only; a status alone only for the summary's last message.
  perform public.thread_summary_recompute_all(array(
    select n.phone_e164::text
    from old_rows o join new_rows n on n.id = o.id
    left join public.thread_summaries s on s.phone_e164 = n.phone_e164
    where o.phone_e164 is not distinct from n.phone_e164
      and ((o.direction, o.created_at) is distinct from (n.direction, n.created_at)
        or (n.direction = 'inbound' and (o.read_at, o.line) is distinct from (n.read_at, n.line))
        or (n.direction = 'outbound' and o.read_at is distinct from n.read_at)
        or (o.body, o.template_key, o.media_mime) is distinct from (n.body, n.template_key, n.media_mime)
        or public.message_is_reaction(o.interactive_payload)
          is distinct from public.message_is_reaction(n.interactive_payload)
        or (o.status is distinct from n.status
          and (s.phone_e164 is null or s.last_message_id = n.id)))));
  return null;
end $$;
revoke all on function public.thread_summaries_on_update() from public, anon, authenticated;
