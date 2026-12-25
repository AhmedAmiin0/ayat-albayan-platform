-- module: hr
-- The people of the academy and their contracts (docs/81-hr.md §6).
--
-- 1. staff_departments: a department and who leads it. A leader who has ended stays on the row
--    until the office names another: the API shows it, the database does not refuse it. The row of
--    whoever leads a department or a person is not deleted (23503): the office names another first.
-- 2. staff_members: one row per person. A teacher or a login keeps its own name and phone; only a
--    person with neither carries own_name. Deleting a teacher or a login leaves the row, which then
--    keeps the name itself (staff_person_rules). lives_abroad: null = not asked yet. version is
--    sent back by an edit (the API raises it).
-- 3. staff_contracts: no two contracts of a person share a day; both end days are included. paid_by
--    says how the work is paid, never how much.
-- RLS on, no policy, nothing granted to a client: the API (service role) checks the staff.* rights
-- and the department. Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop tables staff_contracts, staff_members,
--   staff_departments (cascade: they name each other). btree_gist may stay.

set local lock_timeout = '5s';

create extension if not exists btree_gist with schema extensions;

create table if not exists public.staff_departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position integer not null default 0,
  active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_departments_name_check check (char_length(btrim(name)) between 1 and 60),
  constraint staff_departments_position_check check (position >= 0)
);

create table if not exists public.staff_members (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid unique references public.teachers (id) on delete set null,
  profile_id uuid unique references public.profiles (id) on delete set null,
  applicant_id uuid unique references public.job_applicants (id) on delete set null,
  own_name text,
  own_phone_e164 public.e164,
  job_title text,
  department_id uuid references public.staff_departments (id),
  manager_id uuid references public.staff_members (id),
  work_kind text,
  lives_abroad boolean,
  started_on date,
  ended_on date,
  end_kind text,
  version integer not null default 1,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_members_own_name_check check (
    (own_name is not null) = (teacher_id is null and profile_id is null)
    and char_length(btrim(own_name)) between 1 and 120),
  constraint staff_members_own_phone_check check (own_phone_e164 is null or own_name is not null),
  constraint staff_members_job_title_check check (char_length(btrim(job_title)) between 1 and 80),
  constraint staff_members_manager_check check (manager_id <> id),
  constraint staff_members_work_kind_check check (
    work_kind in ('employee', 'freelancer', 'volunteer')),
  constraint staff_members_days_check check (ended_on >= started_on),
  constraint staff_members_end_check check ((ended_on is null) = (end_kind is null)),
  constraint staff_members_end_kind_check check (
    end_kind in ('resigned', 'ended_by_us', 'term_over', 'other')),
  constraint staff_members_version_check check (version >= 1)
);

alter table public.staff_departments
  add column if not exists leader_id uuid references public.staff_members (id);

create table if not exists public.staff_contracts (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.staff_members (id),
  kind text not null,
  paid_by text,
  from_day date not null,
  until_day date,
  trial_until date,
  notice_days integer,
  registered_no text,
  registered_on date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_contracts_kind_check check (kind in ('open', 'fixed', 'trial')),
  constraint staff_contracts_paid_by_check check (paid_by in ('lesson', 'month')),
  constraint staff_contracts_fixed_check check (kind <> 'fixed' or until_day is not null),
  constraint staff_contracts_days_check check (until_day >= from_day),
  constraint staff_contracts_trial_check check (trial_until >= from_day),
  constraint staff_contracts_notice_check check (notice_days between 0 and 365),
  constraint staff_contracts_registered_check check (
    char_length(btrim(registered_no)) between 1 and 60),
  constraint staff_contracts_no_overlap exclude using gist (
    member_id with =, daterange(from_day, until_day, '[]') with &&)
);

-- One department per name, ignoring case and every space.
create unique index if not exists staff_departments_name_key
  on public.staff_departments (lower(regexp_replace(name, '\s+', '', 'g')));
create index if not exists staff_departments_leader_idx
  on public.staff_departments (leader_id) where leader_id is not null;
create index if not exists staff_departments_created_by_idx
  on public.staff_departments (created_by);

create index if not exists staff_members_department_idx
  on public.staff_members (department_id) where department_id is not null;
create index if not exists staff_members_manager_idx
  on public.staff_members (manager_id) where manager_id is not null;
create index if not exists staff_members_created_by_idx on public.staff_members (created_by);

-- Contracts that end soon; a person's own contracts are read through the exclusion's index.
create index if not exists staff_contracts_until_idx
  on public.staff_contracts (until_day) where until_day is not null;
create index if not exists staff_contracts_created_by_idx on public.staff_contracts (created_by);

drop trigger if exists staff_departments_updated_at on public.staff_departments;
create trigger staff_departments_updated_at before update on public.staff_departments
  for each row execute function public.set_updated_at();
drop trigger if exists staff_members_updated_at on public.staff_members;
create trigger staff_members_updated_at before update on public.staff_members
  for each row execute function public.set_updated_at();
drop trigger if exists staff_contracts_updated_at on public.staff_contracts;
create trigger staff_contracts_updated_at before update on public.staff_contracts
  for each row execute function public.set_updated_at();

alter table public.staff_departments enable row level security;
alter table public.staff_members enable row level security;
alter table public.staff_contracts enable row level security;
revoke all on public.staff_departments, public.staff_members, public.staff_contracts
  from anon, authenticated;
grant select, insert, update, delete
  on public.staff_departments, public.staff_members, public.staff_contracts to service_role;
