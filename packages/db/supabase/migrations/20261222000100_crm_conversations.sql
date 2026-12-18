-- The CRM inside the platform, phase 1 (docs/77 §4, §11 item 1): a chat gets its own identity
-- beside the phone, and a person gets one contact. EXPAND ONLY: new types, tables and nullable
-- columns; no read path changes, nothing is renamed, dropped or deleted. Today's inbox keeps
-- reading messages, thread_summaries and v_threads by phone.
--   * conversations: one per (channel, external_id). A WhatsApp conversation is one per phone across
--     both lines, as thread_summaries; the line stays on each message.
--   * contacts: ONE row per person. lead_id, guardian_id and teacher_id are each nullable and unique
--     where set, and a contact may hold several (a guardian who started as a lead keeps both links).
--   * contact_identities: a person with two numbers (guardian_phones) is one contact, two identities.
--   * messages.conversation_id: filled by migration 20261222000110 for new rows, 120 for old ones.
--   * wa_numbers.channel (default whatsapp), page_id and ig_user_id: the channel-account table.
-- RLS mirrors today's messages exactly: the admin reads all, sales the phones of my_sales_phones(),
-- teachers nothing directly (external_id is a phone, and a teacher never receives one: docs/71
-- Part 2). Only the triggers and the service role write.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback; 130, 120 and 110 first):
--   alter table public.messages drop column if exists conversation_id;
--   drop index if exists public.wa_numbers_channel_enabled_idx;
--   drop index if exists public.wa_numbers_page_id_key;
--   drop index if exists public.wa_numbers_ig_user_id_key;
--   alter table public.wa_numbers drop column if exists ig_user_id, drop column if exists page_id,
--     drop column if exists channel;
--   drop table if exists public.conversations, public.contact_identities, public.contacts;
--   drop type if exists public.conversation_status, public.conversation_channel;

set local lock_timeout = '5s';

do $$
begin
  create type public.conversation_channel as enum ('whatsapp', 'instagram', 'messenger');
exception when duplicate_object then null;
end $$;
do $$
begin
  create type public.conversation_status as enum ('open', 'pending', 'snoozed', 'closed');
exception when duplicate_object then null;
end $$;

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  display_name text check (display_name is null or char_length(display_name) <= 200),
  lead_id uuid references public.leads (id) on delete set null,
  guardian_id uuid references public.guardians (id) on delete set null,
  teacher_id uuid references public.teachers (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One contact per record; each also serves its foreign key and the resolver's lookups.
create unique index if not exists contacts_lead_key on public.contacts (lead_id)
  where lead_id is not null;
create unique index if not exists contacts_guardian_key on public.contacts (guardian_id)
  where guardian_id is not null;
create unique index if not exists contacts_teacher_key on public.contacts (teacher_id)
  where teacher_id is not null;

create table if not exists public.contact_identities (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts (id) on delete cascade,
  channel public.conversation_channel not null,
  external_id text not null check (char_length(external_id) between 1 and 128),
  created_at timestamptz not null default now(),
  constraint contact_identities_channel_external_key unique (channel, external_id),
  constraint contact_identities_whatsapp_e164
    check (channel <> 'whatsapp' or external_id ~ '^\+[1-9][0-9]{7,14}$')
);
create index if not exists contact_identities_contact_idx
  on public.contact_identities (contact_id);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  channel public.conversation_channel not null,
  external_id text not null check (char_length(external_id) between 1 and 128),
  contact_id uuid references public.contacts (id) on delete set null,
  status public.conversation_status not null default 'open',
  assignee_id uuid references public.profiles (id) on delete set null,
  snoozed_until timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_channel_external_key unique (channel, external_id),
  constraint conversations_whatsapp_e164
    check (channel <> 'whatsapp' or external_id ~ '^\+[1-9][0-9]{7,14}$')
);
create index if not exists conversations_contact_idx on public.conversations (contact_id)
  where contact_id is not null;
create index if not exists conversations_assignee_idx on public.conversations (assignee_id)
  where assignee_id is not null;

drop trigger if exists contacts_updated_at on public.contacts;
create trigger contacts_updated_at before update on public.contacts
  for each row execute function public.set_updated_at();
drop trigger if exists conversations_updated_at on public.conversations;
create trigger conversations_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();

-- The new column is null everywhere: the constraint is validated apart, without a long lock.
alter table public.messages add column if not exists conversation_id uuid;
do $$
begin
  alter table public.messages add constraint messages_conversation_fk
    foreign key (conversation_id) references public.conversations (id) on delete set null not valid;
exception when duplicate_object then null;
end $$;
alter table public.messages validate constraint messages_conversation_fk;
create index if not exists messages_conversation_idx
  on public.messages (conversation_id, created_at desc) where conversation_id is not null;
-- The rows still to fill (the backfill and the parity check); empty once the backfill ran.
create index if not exists messages_conversation_missing_idx on public.messages (phone_e164)
  where conversation_id is null;

alter table public.wa_numbers
  add column if not exists channel public.conversation_channel not null default 'whatsapp',
  add column if not exists page_id text check (page_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  add column if not exists ig_user_id text check (ig_user_id ~ '^[A-Za-z0-9_-]{1,64}$');
create unique index if not exists wa_numbers_page_id_key on public.wa_numbers (page_id)
  where page_id is not null;
create unique index if not exists wa_numbers_ig_user_id_key on public.wa_numbers (ig_user_id)
  where ig_user_id is not null;
-- «Is an Instagram / Messenger account connected?» (the section lock, PUT /admin/crm/sections).
create index if not exists wa_numbers_channel_enabled_idx on public.wa_numbers (channel)
  where enabled;

alter table public.contacts enable row level security;
alter table public.contact_identities enable row level security;
alter table public.conversations enable row level security;

drop policy if exists contacts_admin_read on public.contacts;
create policy contacts_admin_read on public.contacts for select to authenticated
  using ((select public.is_admin()));
drop policy if exists contact_identities_admin_read on public.contact_identities;
create policy contact_identities_admin_read on public.contact_identities for select
  to authenticated using ((select public.is_admin()));
drop policy if exists conversations_admin_read on public.conversations;
create policy conversations_admin_read on public.conversations for select to authenticated
  using ((select public.is_admin()));

-- Sales: the same phones messages_sales_read gives them (their leads and their families' numbers).
drop policy if exists contact_identities_sales_read on public.contact_identities;
create policy contact_identities_sales_read on public.contact_identities for select
  to authenticated using (channel = 'whatsapp'
    and external_id in (select p.phone_e164 from public.my_sales_phones() p));
drop policy if exists conversations_sales_read on public.conversations;
create policy conversations_sales_read on public.conversations for select to authenticated
  using (channel = 'whatsapp'
    and external_id in (select p.phone_e164 from public.my_sales_phones() p));
drop policy if exists contacts_sales_read on public.contacts;
create policy contacts_sales_read on public.contacts for select to authenticated
  using (id in (select i.contact_id from public.contact_identities i
    where i.channel = 'whatsapp'
      and i.external_id in (select p.phone_e164 from public.my_sales_phones() p)));

revoke all on public.contacts, public.contact_identities, public.conversations from anon;
revoke insert, update, delete, truncate, references, trigger
  on public.contacts, public.contact_identities, public.conversations from authenticated;
grant select on public.contacts, public.contact_identities, public.conversations to authenticated;
grant all on public.contacts, public.contact_identities, public.conversations to service_role;
