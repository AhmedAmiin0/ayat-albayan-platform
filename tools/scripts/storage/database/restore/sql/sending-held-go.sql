-- Lets go what waited in the copy, one kind and one name at a time, as sending-held.sql shows them:
--   psql <address> -X -v ON_ERROR_STOP=1 -v kind=message -v name=report_ready \
--     -f sending-held-go.sql
-- The platform sends it within a minute, also when the old one had sent it already. A reminder of a
-- lesson that is over does not go out any more, a report never gets too old. A second time finds
-- nothing.
with held as (
  select key, (old_value #>> '{}')::timestamptz as due
  from restore_ops.sending_before
  where kind = :'kind' and kind in ('message', 'event')
), messages as (
  update public.messages m set next_attempt_at = held.due
  from held
  where :'kind' = 'message' and m.id::text = held.key and m.status = 'queued'
    and m.next_attempt_at = '2100-01-01T00:00:00Z' and coalesce(m.template_key, '-') = :'name'
  returning 1
), events as (
  update public.domain_events e set next_attempt_at = held.due
  from held
  where :'kind' = 'event' and e.id::text = held.key and e.kind = :'name'
    and e.processed_at is null and e.parked_at is null
    and e.next_attempt_at = '2100-01-01T00:00:00Z'
  returning 1
)
select (select count(*) from messages) + (select count(*) from events) || ' let go';
