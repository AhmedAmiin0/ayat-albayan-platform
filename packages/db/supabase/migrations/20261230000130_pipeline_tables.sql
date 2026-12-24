-- Custom pipelines and deals (docs/77-crm-pipeline-plan «Custom pipelines and deals», Task 8).
-- EXPAND ONLY: three new tables.
--   * pipelines, pipeline_stages: a name and a position; archiving hides a row and keeps it. No
--     length check on names (the shared zod schema trims them to 1-60), so the later import of
--     the old CRM's 2 pipelines and 10 stages (id, name, position) fits unchanged. Two live
--     pipelines, or two live stages of one pipeline, never share a trimmed, case-folded name
--     (pipelines_live_name_key, pipeline_stages_live_name_key: 23505, the API's 409 name_taken);
--     an archived row frees its name.
--   * deals: a title, a stage and a contact. No money, no won or lost, no owner of its own (the
--     card shows the contact's chat owner). The stage belongs to the deal's pipeline (composite
--     key). contact_id is set null if the contact row ever goes: a merge moves the deals first
--     (crm_contacts_merge, migration 20261230000170), so it is only a safety net.
-- RLS on, no policy, nothing for anon or authenticated, as domain_events: every read and write
-- goes through a service-role RPC (migrations 140-160) behind the Nest guard. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback, then the old merge and absorb bodies of 170 first,
-- then the rollback of 160-140):
--   drop table if exists public.deals, public.pipeline_stages, public.pipelines;

set local lock_timeout = '5s';

create table if not exists public.pipelines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position int not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pipelines_live_idx on public.pipelines (position, id)
  where archived_at is null;
create unique index if not exists pipelines_live_name_key
  on public.pipelines (lower(btrim(name))) where archived_at is null;

create table if not exists public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines (id),
  name text not null,
  position int not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pipeline_stages_pipeline_id_key unique (pipeline_id, id)
);
create index if not exists pipeline_stages_live_idx
  on public.pipeline_stages (pipeline_id, position, id) where archived_at is null;
create unique index if not exists pipeline_stages_live_name_key
  on public.pipeline_stages (pipeline_id, lower(btrim(name))) where archived_at is null;

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines (id),
  stage_id uuid not null,
  contact_id uuid references public.contacts (id) on delete set null,
  title text not null,
  archived_at timestamptz,
  stage_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deals_stage_fkey
    foreign key (pipeline_id, stage_id) references public.pipeline_stages (pipeline_id, id)
);
create index if not exists deals_open_stage_idx on public.deals (pipeline_id, stage_id)
  where archived_at is null;
create index if not exists deals_stage_idx on public.deals (stage_id);
create index if not exists deals_contact_idx on public.deals (contact_id)
  where contact_id is not null;

drop trigger if exists pipelines_updated_at on public.pipelines;
create trigger pipelines_updated_at before update on public.pipelines
  for each row execute function public.set_updated_at();
drop trigger if exists pipeline_stages_updated_at on public.pipeline_stages;
create trigger pipeline_stages_updated_at before update on public.pipeline_stages
  for each row execute function public.set_updated_at();
drop trigger if exists deals_updated_at on public.deals;
create trigger deals_updated_at before update on public.deals
  for each row execute function public.set_updated_at();

alter table public.pipelines enable row level security;
alter table public.pipeline_stages enable row level security;
alter table public.deals enable row level security;
revoke all on public.pipelines, public.pipeline_stages, public.deals from anon, authenticated;
grant all on public.pipelines, public.pipeline_stages, public.deals to service_role;
