-- The newest message of a chat leaves out the slow lane (20261231000200): a campaign must not lift
-- thousands of chats above the ones that wait for an answer.
--   1. thread_summary_recompute(phone): 20261229000620's body, except the last message is the
--      newest that is not slow, else the newest. A chat with no slow row gets exactly today's
--      summary. Both reads walk messages_phone_idx (phone_e164, created_at desc).
--   2. thread_summaries_on_update: 20261229000620's body, plus a change of send_lane recomputes,
--      so the «is it the last message» check (last_message_id) always compares against the same
--      rule the recompute uses.
-- Every inbox reader of «the newest message» (v_threads, v_list_threads, the CRM inbox page)
-- reads thread_summaries, so they all follow. An inbound or staff message after a slow one is the
-- newest, as today.
-- SQL test: e2e/tests/messaging/thread-summary-slow.sql.spec.ts.
-- Idempotent.
--
-- MANUAL ROLLBACK (old bodies first):
--   create or replace function public.thread_summary_recompute(text) … with migration
--     20261229000620_thread_summary_ticks.sql's body, verbatim;
--   create or replace function public.thread_summaries_on_update() … with migration
--     20261229000620_thread_summary_ticks.sql's body, verbatim.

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
    select c.id, c.direction, c.body, c.template_key, c.status, c.media_mime, c.created_at
    from (
      (select 0 as rank, m.id, m.direction, m.body, m.template_key, m.status, m.media_mime,
          m.created_at
        from public.messages m
        where m.phone_e164 = p_phone and not public.message_is_reaction(m.interactive_payload)
          and m.send_lane is null
        order by m.created_at desc, m.id desc limit 1)
      union all
      (select 1 as rank, m.id, m.direction, m.body, m.template_key, m.status, m.media_mime,
          m.created_at
        from public.messages m
        where m.phone_e164 = p_phone and not public.message_is_reaction(m.interactive_payload)
        order by m.created_at desc, m.id desc limit 1)
    ) c
    order by c.rank limit 1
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
        or o.send_lane is distinct from n.send_lane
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
        or o.send_lane is distinct from n.send_lane
        or public.message_is_reaction(o.interactive_payload)
          is distinct from public.message_is_reaction(n.interactive_payload)
        or (o.status is distinct from n.status
          and (s.phone_e164 is null or s.last_message_id = n.id)))));
  return null;
end $$;
revoke all on function public.thread_summaries_on_update() from public, anon, authenticated;
