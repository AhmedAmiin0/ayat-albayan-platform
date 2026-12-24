-- The CSV import of contacts (docs/77 §8, docs/77-crm-contacts-plan «Import»). EXPAND ONLY.
--   * contact_imports: one upload. settings holds the wizard's choices (mapping, duplicate rule,
--     default country, the tag for everyone, the owner or automatic distribution); totals the
--     count report. The raw file is never stored: the API parses it and keeps only the rows.
--   * contact_import_rows: one parsed row, keyed (import_id, row_no), so a retry or a second
--     click finds the row already done and adds nothing twice. state moves pending → created,
--     completed, replaced, skipped or invalid; reason explains a skip or an invalid row.
-- The rows hold personal data: a signed-in read reaches them only for the admin, as on
-- contact_merges; the API reads with the service role and checks contacts.import itself. Only
-- the service role writes. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop table if exists public.contact_import_rows, public.contact_imports;

set local lock_timeout = '5s';

create table if not exists public.contact_imports (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id),
  file_name text not null check (char_length(file_name) between 1 and 200),
  status text not null default 'uploaded'
    check (status in ('uploaded', 'previewed', 'running', 'finished', 'failed')),
  columns text[] not null default '{}' check (cardinality(columns) <= 60),
  row_count int not null default 0 check (row_count between 0 and 5000),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  totals jsonb not null default '{}'::jsonb check (jsonb_typeof(totals) = 'object'),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists contact_imports_created_by_idx
  on public.contact_imports (created_by, created_at desc);

create table if not exists public.contact_import_rows (
  import_id uuid not null references public.contact_imports (id) on delete cascade,
  row_no int not null check (row_no between 1 and 5000),
  cells text[] not null check (cardinality(cells) <= 60),
  state text not null default 'pending'
    check (state in ('pending', 'created', 'completed', 'replaced', 'skipped', 'invalid')),
  reason text check (reason is null or char_length(reason) <= 60),
  contact_id uuid references public.contacts (id) on delete set null,
  done_at timestamptz,
  primary key (import_id, row_no)
);
-- The job's next chunk and the count report read by state.
create index if not exists contact_import_rows_state_idx
  on public.contact_import_rows (import_id, state, row_no);
create index if not exists contact_import_rows_contact_idx
  on public.contact_import_rows (contact_id) where contact_id is not null;

drop trigger if exists contact_imports_updated_at on public.contact_imports;
create trigger contact_imports_updated_at before update on public.contact_imports
  for each row execute function public.set_updated_at();

alter table public.contact_imports enable row level security;
alter table public.contact_import_rows enable row level security;

drop policy if exists contact_imports_admin_read on public.contact_imports;
create policy contact_imports_admin_read on public.contact_imports for select
  to authenticated using ((select public.is_admin()));
drop policy if exists contact_import_rows_admin_read on public.contact_import_rows;
create policy contact_import_rows_admin_read on public.contact_import_rows for select
  to authenticated using ((select public.is_admin()));

revoke all on public.contact_imports, public.contact_import_rows from anon;
revoke insert, update, delete, truncate, references, trigger
  on public.contact_imports, public.contact_import_rows from authenticated;
grant select on public.contact_imports, public.contact_import_rows to authenticated;
grant all on public.contact_imports, public.contact_import_rows to service_role;
