-- One chat card per subject (docs/72 Part 7): the card listeners checked for an existing card
-- before inserting, so two deliveries of one event at once could both post. The database now
-- refuses the second: a channel holds one card per type and subject (the request, the resource,
-- the meeting, else the lesson), and a lesson's started / ended card once per run of the lesson
-- (its start then, as the event ids of 20261218000250). The API reads the refusal (23505) as
-- «already posted». The key is never null: nulls never collide in a unique index.
--
-- The cards are new in this release, so no duplicate exists to block the build. Expand-only:
-- one partial index, built in the migration's transaction (channel_messages holds few card rows).
--
-- MANUAL ROLLBACK (after the code rollback): drop index if exists channel_messages_card_once_idx.

set local lock_timeout = '5s';

create unique index if not exists channel_messages_card_once_idx
  on public.channel_messages (
    channel_id,
    (card ->> 'type'),
    (coalesce(card ->> 'request_id', card ->> 'resource_id', card ->> 'meeting_id',
      card ->> 'lesson_id')),
    (coalesce(case when card ->> 'type' in ('lesson_started', 'lesson_ended')
      then card ->> 'starts_at' end, ''))
  )
  where kind = 'card';
