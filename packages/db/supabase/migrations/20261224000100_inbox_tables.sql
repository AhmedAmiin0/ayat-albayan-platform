-- The CRM inbox, phase 2 (docs/77-crm-inbox-plan Task 2). EXPAND ONLY: new tables, nullable or
-- defaulted columns, one enum value and indexes; today's read path is unchanged.
--   * conversation_notes: internal notes on a chat. Never sent; mentions are profile ids.
--   * conversation_reads: each person's own read mark per chat (my_unread in crm_inbox_page).
--   * conversations.assigned_at: when the current assignee got the chat (the turn picker).
--   * profiles.inbox_available: whether auto-assign may hand this person chats. No availability
--     setting existed before.
--   * profile_presence.viewing_id: the chat a person has open (the «viewing now» badge).
--   * push_kind 'inbox_mention': a bell row only. No database job sends push_notifications rows;
--     PushService sends inline, so the API keeps a mention in-app by calling it with
--     bellOnly: true and the rule registry gives the kind no 'push' channel.
-- RLS on both tables mirrors messages: the admin reads all, sales the chats of my_sales_phones(),
-- a profile its own read marks, teachers nothing directly (they go through the API). Only the
-- service role writes.
-- Indexes are built in the migration's transaction, as the repo's migrations do (messages and
-- conversations are tens of thousands of rows: well under a second).
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback and the rollback of 130, 120 and 110):
--   drop index if exists public.thread_summaries_page_idx,
--     public.messages_conversation_inbound_idx,
--     public.conversations_status_assignee_idx, public.conversations_assignee_assigned_idx,
--     public.conversations_snoozed_idx, public.profile_presence_viewing_idx,
--     public.profiles_inbox_team_idx, public.conversation_notes_author_idx,
--     public.conversations_auto_assign_idx;
--   alter table public.profile_presence drop column if exists viewing_id;
--   alter table public.profiles drop column if exists inbox_available;
--   alter table public.conversations drop column if exists assigned_at;
--   drop table if exists public.conversation_reads, public.conversation_notes;
--   The enum value 'inbox_mention' stays (Postgres cannot drop one); first
--   delete from public.push_notifications where kind = 'inbox_mention'.

set local lock_timeout = '5s';

alter type public.push_kind add value if not exists 'inbox_mention';

create table if not exists public.conversation_notes (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) between 1 and 4000),
  mentions uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);
create index if not exists conversation_notes_conversation_idx
  on public.conversation_notes (conversation_id, created_at);
-- Deleting or merging a profile must not scan the notes.
create index if not exists conversation_notes_author_idx
  on public.conversation_notes (author_id);

create table if not exists public.conversation_reads (
  profile_id uuid references public.profiles (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete cascade,
  last_read_at timestamptz not null,
  primary key (profile_id, conversation_id)
);
create index if not exists conversation_reads_conversation_idx
  on public.conversation_reads (conversation_id);

alter table public.conversations add column if not exists assigned_at timestamptz;
create index if not exists conversations_status_assignee_idx
  on public.conversations (status, assignee_id);
create index if not exists conversations_assignee_assigned_idx
  on public.conversations (assignee_id, assigned_at);
-- crm_inbox_assign_queue: only the pending, unassigned WhatsApp chats, joined on to contacts.
create index if not exists conversations_auto_assign_idx on public.conversations (contact_id)
  where status = 'pending' and assignee_id is null and channel = 'whatsapp';
-- The wake job reads only snoozed chats by due time.
create index if not exists conversations_snoozed_idx on public.conversations (snoozed_until)
  where status = 'snoozed';

alter table public.profiles add column if not exists inbox_available boolean not null default true;
-- crm_inbox_team: the enabled admins and salespeople among every family login.
create index if not exists profiles_inbox_team_idx on public.profiles (role)
  where disabled_at is null and role in ('admin', 'sales');

alter table public.profile_presence add column if not exists viewing_id uuid
  references public.conversations (id) on delete set null;
create index if not exists profile_presence_viewing_idx on public.profile_presence (viewing_id)
  where viewing_id is not null;

-- my_unread: one chat's inbound rows after a read mark, without reading the outbound ones.
create index if not exists messages_conversation_inbound_idx
  on public.messages (conversation_id, created_at)
  where direction = 'inbound' and conversation_id is not null;

-- crm_inbox_page's keyset (last_message_at desc, phone_e164 desc).
create index if not exists thread_summaries_page_idx
  on public.thread_summaries (last_message_at desc, phone_e164 desc);

alter table public.conversation_notes enable row level security;
alter table public.conversation_reads enable row level security;

drop policy if exists conversation_notes_admin_read on public.conversation_notes;
create policy conversation_notes_admin_read on public.conversation_notes for select
  to authenticated using ((select public.is_admin()));
drop policy if exists conversation_reads_admin_read on public.conversation_reads;
create policy conversation_reads_admin_read on public.conversation_reads for select
  to authenticated using ((select public.is_admin()));
drop policy if exists conversation_reads_own_read on public.conversation_reads;
create policy conversation_reads_own_read on public.conversation_reads for select
  to authenticated using (profile_id = (select auth.uid()));

-- Sales: the chats of the phones messages_sales_read gives them.
drop policy if exists conversation_notes_sales_read on public.conversation_notes;
create policy conversation_notes_sales_read on public.conversation_notes for select
  to authenticated using (conversation_id in (select c.id from public.conversations c
    where c.channel = 'whatsapp'
      and c.external_id in (select p.phone_e164 from public.my_sales_phones() p)));
drop policy if exists conversation_reads_sales_read on public.conversation_reads;
create policy conversation_reads_sales_read on public.conversation_reads for select
  to authenticated using (conversation_id in (select c.id from public.conversations c
    where c.channel = 'whatsapp'
      and c.external_id in (select p.phone_e164 from public.my_sales_phones() p)));

revoke all on public.conversation_notes, public.conversation_reads from anon;
revoke insert, update, delete, truncate, references, trigger
  on public.conversation_notes, public.conversation_reads from authenticated;
grant select on public.conversation_notes, public.conversation_reads to authenticated;
grant all on public.conversation_notes, public.conversation_reads to service_role;
