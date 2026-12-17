-- Cards in the student channel (docs/72 Part 7): the reschedule request and its answer, the lesson's
-- start and end bubbles, a lesson resource and a meeting invite are channel_messages of kind 'card'
-- sent by sender_role 'system' (no sender login). card holds ids and instants only (the shared
-- channelCardSchema); body keeps a short plain text for apps that do not read cards yet.
-- A card carries no file. Expand-only: one nullable column, relaxed checks validated apart, one
-- partial index for the saved media tabs' paged read by kind. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback, once no card row is left): restore the checks of
-- 20261117090300 and 20261116000200, drop card and channel_messages_kind_idx.

set local lock_timeout = '5s';

alter table public.channel_messages add column if not exists card jsonb;

alter table public.channel_messages drop constraint if exists channel_messages_sender_role_check;
alter table public.channel_messages add constraint channel_messages_sender_role_check
  check (sender_role in ('teacher', 'guardian', 'student', 'sales', 'system')) not valid;
alter table public.channel_messages validate constraint channel_messages_sender_role_check;

alter table public.channel_messages drop constraint if exists channel_messages_kind_check;
alter table public.channel_messages add constraint channel_messages_kind_check
  check (kind in ('text', 'photo', 'pdf', 'voice', 'card')
    and (quote_kind is null or quote_kind in ('text', 'photo', 'pdf', 'voice', 'card'))) not valid;
alter table public.channel_messages validate constraint channel_messages_kind_check;

alter table public.channel_messages drop constraint if exists channel_messages_attachment_check;
alter table public.channel_messages add constraint channel_messages_attachment_check
  check ((kind in ('text', 'card')) = (attachment_path is null)
    and (attachment_path is null or (attachment_mime is not null and attachment_name is not null
      and attachment_size between 1 and 15728640))
    and (attachment_duration_ms is null or attachment_duration_ms >= 0)) not valid;
alter table public.channel_messages validate constraint channel_messages_attachment_check;

-- A card row has its card and is sent by the system; no other row has one.
alter table public.channel_messages drop constraint if exists channel_messages_card_check;
alter table public.channel_messages add constraint channel_messages_card_check
  check ((kind = 'card') = (card is not null)
    and (kind = 'card') = (sender_role = 'system')
    and (card is null or jsonb_typeof(card) = 'object')) not valid;
alter table public.channel_messages validate constraint channel_messages_card_check;

create index if not exists channel_messages_kind_idx
  on public.channel_messages (channel_id, kind, created_at desc) where deleted_at is null;
