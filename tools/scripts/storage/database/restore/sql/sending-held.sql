-- What waited in the copy and is still held: `<kind>|<name>|<how many>`, one a line, never a name
-- of a person. Kind and name are the words that sending-held-go.sql asks for; `-` is a message that
-- was written by hand and has no template.
select 'event', e.kind, count(*)
from restore_ops.sending_before b
join public.domain_events e on b.kind = 'event' and e.id::text = b.key
where e.processed_at is null and e.parked_at is null
  and e.next_attempt_at = '2100-01-01T00:00:00Z'
group by e.kind
union all
select 'message', coalesce(m.template_key, '-'), count(*)
from restore_ops.sending_before b
join public.messages m on b.kind = 'message' and m.id::text = b.key
where m.status = 'queued' and m.next_attempt_at = '2100-01-01T00:00:00Z'
group by m.template_key
order by 1, 3 desc, 2;
