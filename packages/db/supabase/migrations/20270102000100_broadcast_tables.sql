-- «الحملات» (docs/77-crm-campaigns-plan, Data): one approved marketing template to an audience
-- fixed at the start, sent through the slow lane so lessons always go first.
--   * crm_broadcasts: one campaign. state moves only through crm_broadcast_move (and
--     crm_broadcasts_pause_all); version is its compare-and-set. sender_key is the sending
--     wa_numbers.id with no foreign key, so a number stays deletable: a missing or disabled sender
--     holds the campaign (sender_gone). A non-draft has its sender, template, audience and count.
--     run_since is the last move to running: the hold rule reads only rows finished since.
--   * crm_broadcasts_one_running: one running campaign per sending number.
--   * crm_broadcast_people: the people fixed at the start, one row per contact and per address,
--     so nobody gets the same campaign twice. message_id is set while queued (a stopped person
--     may keep it). No foreign key on contact_id or message_id: a merge deletes a contact and
--     must not lock these rows.
-- RLS on, no policy, nothing granted to clients: every read and write goes through a
-- service_role function. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback and the functions of 20270102000120-150):
--   drop table if exists public.crm_broadcast_people;
--   drop table if exists public.crm_broadcasts;

set local lock_timeout = '5s';

create table if not exists public.crm_broadcasts (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'حملة جديدة' check (char_length(name) between 1 and 80),
  sender_key uuid,
  template_key text,
  params jsonb not null default '{}',
  audience jsonb,
  state text not null default 'draft'
    check (state in ('draft', 'scheduled', 'running', 'paused', 'held', 'done', 'cancelled')),
  wait_reason text
    check (wait_reason in ('rest', 'day_cap', 'no_room', 'sender_busy', 'section_off')),
  starts_at timestamptz,
  started_at timestamptz,
  started_by uuid references public.profiles (id) on delete set null,
  run_since timestamptz,
  finished_at timestamptz,
  per_minute int not null default 20 check (per_minute between 1 and 20),
  day_cap int not null default 250 check (day_cap between 1 and 250),
  people_total int check (people_total >= 0),
  left_out jsonb not null default '{}',
  held_reason text check (held_reason in
    ('fail_rate', 'spam_limit', 'no_balance', 'token', 'template_paused', 'sender_gone')),
  imported boolean not null default false,
  tests_sent int not null default 0 check (tests_sent >= 0),
  last_test_at timestamptz,
  copy_of uuid,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1 check (version >= 1),
  constraint crm_broadcasts_held_reason check ((state = 'held') = (held_reason is not null)),
  constraint crm_broadcasts_ready check (state = 'draft' or (sender_key is not null
    and template_key is not null and audience is not null and people_total is not null))
);

create unique index if not exists crm_broadcasts_one_running
  on public.crm_broadcasts (sender_key) where state = 'running';
create index if not exists crm_broadcasts_state_starts_idx
  on public.crm_broadcasts (state, starts_at);
create index if not exists crm_broadcasts_created_idx
  on public.crm_broadcasts (created_at desc, id desc);
create index if not exists crm_broadcasts_started_by_idx
  on public.crm_broadcasts (started_by) where started_by is not null;
create index if not exists crm_broadcasts_created_by_idx
  on public.crm_broadcasts (created_by) where created_by is not null;

create table if not exists public.crm_broadcast_people (
  id uuid primary key default gen_random_uuid(),
  broadcast_id uuid not null references public.crm_broadcasts (id) on delete cascade,
  contact_id uuid not null,
  channel public.conversation_channel not null default 'whatsapp'
    check (channel = 'whatsapp'),
  external_id text not null check (external_id ~ '^\+[1-9][0-9]{7,14}$'),
  params jsonb not null default '{}',
  state text not null check (state in ('waiting', 'queued', 'left_out', 'stopped')),
  reason text,
  try_no int not null default 0 check (try_no >= 0),
  message_id uuid,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  constraint crm_broadcast_people_one_contact unique (broadcast_id, contact_id),
  constraint crm_broadcast_people_one_address unique (broadcast_id, channel, external_id),
  constraint crm_broadcast_people_reason
    check ((state in ('left_out', 'stopped')) = (reason is not null)),
  constraint crm_broadcast_people_message
    check (state = 'stopped' or (state = 'queued') = (message_id is not null))
);

create index if not exists crm_broadcast_people_state_idx
  on public.crm_broadcast_people (broadcast_id, state, id);
create index if not exists crm_broadcast_people_message_idx
  on public.crm_broadcast_people (message_id) where message_id is not null;

alter table public.crm_broadcasts enable row level security;
alter table public.crm_broadcast_people enable row level security;
revoke all on public.crm_broadcasts from public, anon, authenticated;
revoke all on public.crm_broadcast_people from public, anon, authenticated;
grant select, insert, update, delete on public.crm_broadcasts to service_role;
grant select, insert, update, delete on public.crm_broadcast_people to service_role;

drop trigger if exists crm_broadcasts_updated_at on public.crm_broadcasts;
create trigger crm_broadcasts_updated_at before update on public.crm_broadcasts
  for each row execute function public.set_updated_at();
