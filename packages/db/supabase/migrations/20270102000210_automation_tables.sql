-- Automations (docs/77-crm-automations-plan, Data): an automation, its frozen published versions,
-- the runs of one person through one version, and the steps a run has done.
--   * crm_automations: the draft (jsonb, checked by the API's zod schema), the live version and
--     the state. stop_reason is set exactly while stopped; on needs a live version and on_by (the
--     profile that switched it on, a uuid without FK: rule 14 stops the automation when it is
--     disabled or gone).
--   * crm_automation_versions: never changed or deleted once written (trigger
--     crm_automation_versions_frozen; rule 7). A run keeps its version. published_by has no FK:
--     ON DELETE SET NULL would update a frozen row and block deleting a profile.
--   * crm_automation_runs: contact_id has no FK (a merge deletes a contact; the merge listener
--     moves runs). Rule 11: one run per (automation, event key); one open run per automation and
--     contact; one run per automation and contact for a «once» automation (test runs apart).
--   * crm_automation_steps: one row per done step (primary key run, step key): a step is never
--     done twice.
--   * contact_tags.via / via_run (rule 3): who added the tag; an import's tag starts nothing and
--     an automation's tag starts at its run's depth + 1.
-- RLS on with no policy and nothing granted to anon or authenticated: the API reads and writes
-- through the service role only. The new columns of contact_tags have constant defaults, so no
-- row is rewritten.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback and the rollback of 220-240):
--   drop table if exists public.crm_automation_steps, public.crm_automation_runs;
--   alter table public.crm_automations drop constraint if exists crm_automations_live_fk;
--   drop table if exists public.crm_automation_versions, public.crm_automations;
--   drop function if exists public.crm_automation_versions_frozen();
--   The two contact_tags columns stay (their readers are gone).

set local lock_timeout = '5s';

create table if not exists public.crm_automations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  state text not null default 'off' check (state in ('off', 'on', 'stopped')),
  stop_reason text check (stop_reason in ('too_many_starts', 'actor_gone')),
  live_version uuid,
  draft jsonb not null,
  sender_key uuid references public.wa_numbers (id) on delete set null,
  once boolean not null default true,
  include_families boolean not null default false,
  on_by uuid,
  imported boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  constraint crm_automations_stop_reason check ((state = 'stopped') = (stop_reason is not null)),
  constraint crm_automations_on_ready
    check (state <> 'on' or (live_version is not null and on_by is not null))
);

create table if not exists public.crm_automation_versions (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.crm_automations (id) on delete cascade,
  no int not null check (no > 0),
  trigger_kind text not null
    check (trigger_kind in ('tag_added', 'message', 'stage_changed', 'schedule')),
  trigger jsonb not null,
  steps jsonb not null,
  published_by uuid,
  published_at timestamptz not null default now(),
  unique (automation_id, no)
);
create index if not exists crm_automation_versions_kind_idx
  on public.crm_automation_versions (trigger_kind, automation_id);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'crm_automations_live_fk') then
    alter table public.crm_automations add constraint crm_automations_live_fk
      foreign key (live_version) references public.crm_automation_versions (id);
  end if;
end $$;

create or replace function public.crm_automation_versions_frozen() returns trigger
  language plpgsql set search_path = '' as $$
begin
  raise exception 'a published automation version never changes' using errcode = '55000';
end $$;
drop trigger if exists crm_automation_versions_frozen on public.crm_automation_versions;
create trigger crm_automation_versions_frozen
  before update or delete on public.crm_automation_versions
  for each row execute function public.crm_automation_versions_frozen();

create table if not exists public.crm_automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.crm_automations (id) on delete cascade,
  version_id uuid not null references public.crm_automation_versions (id),
  contact_id uuid not null,
  event_key text not null check (char_length(event_key) between 1 and 200),
  state text not null default 'waiting'
    check (state in ('waiting', 'working', 'done', 'ended', 'failed')),
  end_reason text check (end_reason in ('replied', 'staff_wrote', 'stopped', 'became_family',
    'paused_by_staff', 'follow_ups_active', 'staff_stop', 'turned_off', 'section_off',
    'window_closed', 'merged', 'contact_gone')),
  next_step text,
  due_at timestamptz,
  lease_until timestamptz,
  depth int not null default 1 check (depth between 1 and 3),
  cause_run_id uuid,
  is_test boolean not null default false,
  once boolean not null,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  unique (automation_id, event_key),
  constraint crm_automation_runs_end check ((state = 'ended') = (end_reason is not null))
);
create unique index if not exists crm_automation_runs_open_uidx
  on public.crm_automation_runs (automation_id, contact_id)
  where state in ('waiting', 'working');
create unique index if not exists crm_automation_runs_once_uidx
  on public.crm_automation_runs (automation_id, contact_id)
  where once and not is_test;
create index if not exists crm_automation_runs_due_idx
  on public.crm_automation_runs (due_at) where state = 'waiting';
create index if not exists crm_automation_runs_lease_idx
  on public.crm_automation_runs (lease_until) where state = 'working';
create index if not exists crm_automation_runs_contact_idx
  on public.crm_automation_runs (contact_id, state);
create index if not exists crm_automation_runs_started_idx
  on public.crm_automation_runs (automation_id, started_at);

create table if not exists public.crm_automation_steps (
  run_id uuid not null references public.crm_automation_runs (id) on delete cascade,
  step_key text not null,
  outcome text not null,
  message_id uuid,
  done_at timestamptz not null default now(),
  primary key (run_id, step_key)
);

alter table public.contact_tags
  add column if not exists via text not null default 'person',
  add column if not exists via_run uuid;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'contact_tags_via_check') then
    alter table public.contact_tags add constraint contact_tags_via_check
      check (via in ('person', 'import', 'automation'));
  end if;
end $$;

alter table public.crm_automations enable row level security;
alter table public.crm_automation_versions enable row level security;
alter table public.crm_automation_runs enable row level security;
alter table public.crm_automation_steps enable row level security;
revoke all on table public.crm_automations, public.crm_automation_versions,
  public.crm_automation_runs, public.crm_automation_steps from anon, authenticated;
revoke all on function public.crm_automation_versions_frozen() from public, anon, authenticated;
