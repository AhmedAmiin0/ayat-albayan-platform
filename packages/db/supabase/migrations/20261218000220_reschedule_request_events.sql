-- Domain events of the family's reschedule request (docs/72 Part 7 item 2). A trigger on
-- lesson_proposals enqueues them in the same transaction as the change (outbox, migration
-- 20261123000100), ids only:
--   reschedule_request.created  {request_id, lesson_id}: a family request inserted as pending;
--   reschedule_request.answered {request_id, lesson_id, accepted}: accepted once the moved lesson
--     is linked (new_lesson_id set), declined when pending becomes rejected. The approve claim
--     (pending -> approved) alone is no answer: a failed move hands the claim back to pending.
-- The event id is derived from the request id and the kind (md5 shaped as a version 5 uuid), so a
-- repeat of the same change is a no-op in the outbox. Teacher proposals emit nothing.
-- The API's listener posts one chat card per request and answer; a partial expression index lets
-- it find a card it already posted (a repeated delivery) without scanning the channel messages.
-- Idempotent, expand-only: one function, one trigger, one index.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop index if exists public.channel_messages_card_request_idx;
--   drop trigger if exists lesson_proposals_domain_events on public.lesson_proposals;
--   drop function if exists public.lesson_proposals_domain_events();

set local lock_timeout = '5s';

create or replace function public.lesson_proposals_domain_events() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_kind text;
  v_payload jsonb := jsonb_build_object('request_id', new.id, 'lesson_id', new.lesson_id);
  v_hash text;
begin
  if new.requested_by <> 'family' then
    return new;
  end if;
  if tg_op = 'INSERT' and new.status = 'pending' then
    v_kind := 'reschedule_request.created';
  elsif tg_op = 'UPDATE' and new.status = 'approved' and old.new_lesson_id is null
    and new.new_lesson_id is not null then
    v_kind := 'reschedule_request.answered';
    v_payload := v_payload || jsonb_build_object('accepted', true);
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'rejected' then
    v_kind := 'reschedule_request.answered';
    v_payload := v_payload || jsonb_build_object('accepted', false);
  else
    return new;
  end if;
  -- Version nibble 5 and variant bits 10xx: the API parses event ids as RFC 4122 uuids.
  v_hash := md5(v_kind || ':' || new.id::text);
  v_hash := overlay(v_hash placing '5' from 13 for 1);
  v_hash := overlay(v_hash placing to_hex((('x' || substr(v_hash, 17, 2))::bit(8)::int & 63) | 128)
    from 17 for 2);
  perform public.enqueue_domain_event(v_kind, v_payload, v_hash::uuid);
  return new;
end;
$$;

revoke execute on function public.lesson_proposals_domain_events() from public, anon, authenticated;

drop trigger if exists lesson_proposals_domain_events on public.lesson_proposals;
create trigger lesson_proposals_domain_events
  after insert or update of status, new_lesson_id on public.lesson_proposals
  for each row execute function public.lesson_proposals_domain_events();

create index if not exists channel_messages_card_request_idx
  on public.channel_messages ((card ->> 'request_id'), (card ->> 'type'))
  where kind = 'card';
