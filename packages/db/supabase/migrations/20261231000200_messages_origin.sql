-- Messages that a job writes (a broadcast, an automation, an answer, an API call) carry where they
-- came from and may wait in the slow sending lane. All three empty = exactly today's row.
--   * send_lane: null or 'slow'. A slow row is sent by its own lane, only when no chat or main row
--     of that number is due (the sender's drain), so a campaign never delays a lesson reminder.
--   * origin_kind / origin_id: the owner the sender asks right before such a row goes; a row
--     without an origin asks nobody.
--   * Two partial indexes: the rows of one origin; the slow lane's due read.
--   * Checks added not valid, then validated. All of it runs in the migration's one transaction,
--     so the add column lock is held to the end: at today's size (tens of thousands of rows) the
--     scans and index builds take well under a second; lock_timeout keeps it from queueing.
-- No row is changed; RLS on messages is untouched. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback and the rollback of 20261231000300):
--   drop index if exists public.messages_origin_idx, public.messages_slow_due_idx;
--   alter table public.messages drop constraint if exists messages_send_lane_check,
--     drop constraint if exists messages_origin_kind_check,
--     drop constraint if exists messages_origin_pair_check;
--   alter table public.messages drop column if exists send_lane,
--     drop column if exists origin_kind, drop column if exists origin_id;

set local lock_timeout = '5s';

alter table public.messages
  add column if not exists send_lane text,
  add column if not exists origin_kind text,
  add column if not exists origin_id uuid;

do $$
begin
  alter table public.messages add constraint messages_send_lane_check
    check (send_lane in ('slow')) not valid;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.messages add constraint messages_origin_kind_check
    check (origin_kind in ('broadcast', 'automation', 'answer', 'api')) not valid;
exception when duplicate_object then null;
end $$;

-- An origin id without its kind would name nobody to ask.
do $$
begin
  alter table public.messages add constraint messages_origin_pair_check
    check (origin_id is null or origin_kind is not null) not valid;
exception when duplicate_object then null;
end $$;

alter table public.messages validate constraint messages_send_lane_check;
alter table public.messages validate constraint messages_origin_kind_check;
alter table public.messages validate constraint messages_origin_pair_check;

create index if not exists messages_origin_idx on public.messages (origin_id)
  where origin_id is not null;
create index if not exists messages_slow_due_idx on public.messages (scheduled_for)
  where status = 'queued' and send_lane = 'slow';
