-- The two writes of message_opt_outs (20261231000100), each one statement so two callers that race
-- (a webhook stop and a staff stop of the same person) never fail on the open-stop unique index.
--   * message_opt_outs_stop(channel, ids, source, by, message): opens a stop for every address
--     that has none open; an open one is kept as it is. Returns how many were opened.
--   * message_opt_outs_allow(channel, ids, source, by): ends every open stop of those addresses.
--     Returns how many were ended.
-- A whatsapp address that is not E.164 fails the table's check: the caller passes only stored
-- phones. Service role only.
-- Idempotent.
--
-- MANUAL ROLLBACK (nothing older is replaced):
--   drop function if exists public.message_opt_outs_stop(text, text[], text, uuid, uuid),
--     public.message_opt_outs_allow(text, text[], text, uuid);

set local lock_timeout = '5s';

create or replace function public.message_opt_outs_stop(
  p_channel text, p_ids text[], p_source text, p_by uuid default null,
  p_message uuid default null
) returns integer
  language sql volatile security definer set search_path = '' as $$
  with opened as (
    insert into public.message_opt_outs (channel, external_id, topic, source, by_id, message_id)
    select p_channel, d.x, 'marketing', p_source, p_by, p_message
    from (select distinct x from unnest(p_ids) as x where x is not null) d
    on conflict (channel, external_id, topic) where ended_at is null do nothing
    returning 1
  )
  select count(*)::int from opened
$$;
revoke all on function public.message_opt_outs_stop(text, text[], text, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.message_opt_outs_stop(text, text[], text, uuid, uuid)
  to service_role;

create or replace function public.message_opt_outs_allow(
  p_channel text, p_ids text[], p_source text, p_by uuid default null
) returns integer
  language sql volatile security definer set search_path = '' as $$
  with ended as (
    update public.message_opt_outs o
      set ended_at = now(), ended_by = p_by, ended_source = p_source
      where o.channel = p_channel and o.external_id = any (p_ids) and o.topic = 'marketing'
        and o.ended_at is null
    returning 1
  )
  select count(*)::int from ended
$$;
revoke all on function public.message_opt_outs_allow(text, text[], text, uuid)
  from public, anon, authenticated;
grant execute on function public.message_opt_outs_allow(text, text[], text, uuid)
  to service_role;
