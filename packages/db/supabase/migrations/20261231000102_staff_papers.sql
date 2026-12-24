-- module: hr
-- The papers of the staff file (docs/81-hr.md §3, §4).
--
-- 1. staff_paper_kinds: which papers the academy asks for. The five seeded kinds have a key; one
--    the academy adds has none. remind_days: days before the end, the farthest first.
-- 2. staff_papers: one row per uploaded file. deleted_at hides it at once, the file goes later.
-- 3. staff_opens: who opened a paper, a health reason or a bank account. Insert only: a trigger
--    refuses every change, also from the service role, and no value is copied into it.
-- RLS on, no policy, nothing granted to a client. Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop tables staff_opens, staff_papers and
--   staff_paper_kinds, and function staff_opens_append_only().

set local lock_timeout = '5s';

create table if not exists public.staff_paper_kinds (
  id uuid primary key default gen_random_uuid(),
  key text unique,
  name text not null,
  audience text not null default 'everyone',
  required boolean not null default false,
  remind_days integer[] not null default '{}',
  keep_months integer,
  position integer not null default 0,
  active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_paper_kinds_key_check check (key ~ '^[a-z_]{1,40}$'),
  constraint staff_paper_kinds_name_check check (char_length(btrim(name)) between 1 and 60),
  constraint staff_paper_kinds_audience_check check (
    audience in ('everyone', 'teachers', 'abroad')),
  constraint staff_paper_kinds_remind_check check (
    cardinality(remind_days) <= 5 and array_position(remind_days, null) is null
    and 0 <= all (remind_days) and 365 >= all (remind_days)),
  constraint staff_paper_kinds_remind_order_check check (
    (remind_days[1] > remind_days[2]) is not false
    and (remind_days[2] > remind_days[3]) is not false
    and (remind_days[3] > remind_days[4]) is not false
    and (remind_days[4] > remind_days[5]) is not false),
  constraint staff_paper_kinds_keep_check check (keep_months between 0 and 240),
  constraint staff_paper_kinds_position_check check (position >= 0)
);

create table if not exists public.staff_papers (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.staff_members (id),
  kind_id uuid not null references public.staff_paper_kinds (id),
  path text not null,
  mime text not null,
  size integer not null,
  sha256 text not null,
  valid_until date,
  replaced_by uuid references public.staff_papers (id),
  deleted_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_papers_path_check check (char_length(path) between 1 and 300),
  constraint staff_papers_mime_check check (
    mime in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  constraint staff_papers_size_check check (size between 1 and 10485760),
  constraint staff_papers_sha256_check check (sha256 ~ '^[0-9a-f]{64}$'),
  constraint staff_papers_replaced_check check (replaced_by <> id)
);

create table if not exists public.staff_opens (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.staff_members (id),
  what text not null,
  subject_id uuid,
  opened_by uuid not null references public.profiles (id),
  opened_at timestamptz not null default now(),
  constraint staff_opens_what_check check (what in ('paper', 'health', 'account')),
  constraint staff_opens_subject_check check (what = 'account' or subject_id is not null)
);

create unique index if not exists staff_paper_kinds_name_key
  on public.staff_paper_kinds (lower(regexp_replace(name, '\s+', '', 'g')));
create index if not exists staff_paper_kinds_created_by_idx
  on public.staff_paper_kinds (created_by);
-- The same file twice for one person is one paper, until it is deleted.
create unique index if not exists staff_papers_file_key
  on public.staff_papers (member_id, sha256) where deleted_at is null;
create index if not exists staff_papers_member_idx on public.staff_papers (member_id, kind_id);
create index if not exists staff_papers_kind_idx on public.staff_papers (kind_id);
create index if not exists staff_papers_valid_idx on public.staff_papers (valid_until)
  where deleted_at is null and replaced_by is null and valid_until is not null;
create index if not exists staff_papers_replaced_idx
  on public.staff_papers (replaced_by) where replaced_by is not null;
create index if not exists staff_papers_created_by_idx on public.staff_papers (created_by);
create index if not exists staff_opens_member_idx
  on public.staff_opens (member_id, opened_at desc);
create index if not exists staff_opens_opened_by_idx on public.staff_opens (opened_by);

drop trigger if exists staff_paper_kinds_updated_at on public.staff_paper_kinds;
create trigger staff_paper_kinds_updated_at before update on public.staff_paper_kinds
  for each row execute function public.set_updated_at();
drop trigger if exists staff_papers_updated_at on public.staff_papers;
create trigger staff_papers_updated_at before update on public.staff_papers
  for each row execute function public.set_updated_at();

create or replace function public.staff_opens_append_only() returns trigger
  language plpgsql set search_path = '' as $$
begin
  raise exception 'staff_opens_append_only' using errcode = '23514';
end $$;

drop trigger if exists staff_opens_append_only on public.staff_opens;
create trigger staff_opens_append_only before update or delete on public.staff_opens
  for each row execute function public.staff_opens_append_only();
drop trigger if exists staff_opens_no_truncate on public.staff_opens;
create trigger staff_opens_no_truncate before truncate on public.staff_opens
  for each statement execute function public.staff_opens_append_only();

alter table public.staff_paper_kinds enable row level security;
alter table public.staff_papers enable row level security;
alter table public.staff_opens enable row level security;
revoke all on public.staff_paper_kinds, public.staff_papers, public.staff_opens
  from anon, authenticated;
grant select, insert, update, delete on public.staff_paper_kinds, public.staff_papers
  to service_role;
revoke all on public.staff_opens from service_role;
grant select, insert on public.staff_opens to service_role;
