-- The CRM contacts, phase 3 (docs/77 §8 «Contacts», docs/77-crm-contacts-plan Task 2). EXPAND
-- ONLY: new tables, one enum, nullable or generated columns on contacts, indexes.
--   * tags, contact_tags: a tag's name is unique ignoring case and surrounding spaces; colour is
--     one of the six avatar tones (packages/catalog avatarTones, AA in both themes). Archiving
--     hides a tag and keeps every contact_tags row.
--   * custom_fields, contact_field_values: text, number, date, yes/no or choice; a value is stored
--     as its canonical text (the API parses it with the field's zod schema), so one index serves
--     the filter. Archiving hides a field and keeps its values.
--   * contact_views: a person's own saved filters; nobody else reads them.
--   * contact_merges: who merged what into which contact, with a snapshot of the merged one.
--   * contact_handles: an Instagram or Facebook handle a person typed or imported, without «@»
--     and in lower case. Never Meta's id: contact_identities and conversations keep IGSID/PSID
--     (docs/77 §4), so a handle is never written there.
--   * contacts.emptied_at: a contact whose identity moved to another person's contact and that
--     holds nothing else (crm_contact_absorb, migration 20261229000120). Hidden from the list.
--   * contacts.search_text: the stored fold of the name (search_fold, migration
--     20261106000400) with a trigram index.
-- RLS: reads mirror contacts (a row is readable when its contact is; tags and fields when the
-- reader can read any contact); views only by their owner. Only the service role writes.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback and the rollback of 110–170):
--   drop table if exists public.contact_handles, public.contact_merges, public.contact_views,
--     public.contact_field_values, public.custom_fields, public.contact_tags, public.tags;
--   drop type if exists public.custom_field_kind;
--   drop index if exists public.contacts_search_trgm_idx, public.contacts_live_idx,
--     public.contacts_created_by_idx;
--   alter table public.contacts drop column if exists search_text,
--     drop column if exists emptied_at, drop column if exists created_by;

set local lock_timeout = '5s';

do $$
begin
  create type public.custom_field_kind as enum ('text', 'number', 'date', 'boolean', 'choice');
exception when duplicate_object then null;
end $$;

alter table public.contacts
  add column if not exists emptied_at timestamptz,
  add column if not exists created_by uuid references public.profiles (id) on delete set null,
  add column if not exists search_text text
    generated always as (public.search_fold(coalesce(display_name, ''))) stored;
create index if not exists contacts_search_trgm_idx on public.contacts
  using gin (search_text extensions.gin_trgm_ops);
-- The list reads live contacts only; emptied ones stay for their history.
create index if not exists contacts_live_idx on public.contacts (id) where emptied_at is null;
create index if not exists contacts_created_by_idx on public.contacts (created_by)
  where created_by is not null;

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  color smallint not null default 0 check (color between 0 and 5),
  archived_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists tags_name_key on public.tags (lower(btrim(name)));
create index if not exists tags_created_by_idx on public.tags (created_by)
  where created_by is not null;

create table if not exists public.contact_tags (
  contact_id uuid not null references public.contacts (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  added_by uuid references public.profiles (id) on delete set null,
  added_at timestamptz not null default now(),
  primary key (contact_id, tag_id)
);
-- The tag filter and the counts per tag.
create index if not exists contact_tags_tag_idx on public.contact_tags (tag_id, contact_id);
create index if not exists contact_tags_added_by_idx on public.contact_tags (added_by)
  where added_by is not null;

create table if not exists public.custom_fields (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  kind public.custom_field_kind not null,
  choices text[] not null default '{}' check (cardinality(choices) <= 50),
  position int not null default 0,
  archived_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint custom_fields_choices_kind check (kind = 'choice' or cardinality(choices) = 0)
);
create unique index if not exists custom_fields_name_key
  on public.custom_fields (lower(btrim(name)));
create index if not exists custom_fields_created_by_idx on public.custom_fields (created_by)
  where created_by is not null;

create table if not exists public.contact_field_values (
  contact_id uuid not null references public.contacts (id) on delete cascade,
  field_id uuid not null references public.custom_fields (id) on delete cascade,
  value text not null check (char_length(value) between 1 and 500),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (contact_id, field_id)
);
-- The field filter: one field, one value.
create index if not exists contact_field_values_filter_idx
  on public.contact_field_values (field_id, value);
create index if not exists contact_field_values_updated_by_idx
  on public.contact_field_values (updated_by) where updated_by is not null;

create table if not exists public.contact_views (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  filters jsonb not null default '{}'::jsonb check (jsonb_typeof(filters) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists contact_views_owner_name_key
  on public.contact_views (owner_id, lower(btrim(name)));

-- kept_id and merged_id carry no foreign key: the merged row is removed, and a kept contact
-- merged later hands its history on (crm_contacts_merge, crm_contact_absorb).
create table if not exists public.contact_merges (
  id uuid primary key default gen_random_uuid(),
  kept_id uuid not null,
  merged_id uuid not null,
  merged_lead_id uuid,
  merged_by uuid references public.profiles (id) on delete set null,
  merged_at timestamptz not null default now(),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object')
);
create index if not exists contact_merges_kept_idx on public.contact_merges (kept_id);
create index if not exists contact_merges_lead_idx on public.contact_merges (merged_lead_id)
  where merged_lead_id is not null;
create index if not exists contact_merges_by_idx on public.contact_merges (merged_by)
  where merged_by is not null;

create table if not exists public.contact_handles (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts (id) on delete cascade,
  channel public.conversation_channel not null check (channel in ('instagram', 'messenger')),
  handle text not null check (char_length(handle) between 1 and 100
    and handle = lower(handle) and handle !~ '^@' and handle !~ '\s'),
  created_at timestamptz not null default now(),
  constraint contact_handles_channel_handle_key unique (channel, handle)
);
create index if not exists contact_handles_contact_idx on public.contact_handles (contact_id);
create index if not exists contact_handles_trgm_idx on public.contact_handles
  using gin (handle extensions.gin_trgm_ops);

drop trigger if exists tags_updated_at on public.tags;
create trigger tags_updated_at before update on public.tags
  for each row execute function public.set_updated_at();
drop trigger if exists custom_fields_updated_at on public.custom_fields;
create trigger custom_fields_updated_at before update on public.custom_fields
  for each row execute function public.set_updated_at();
drop trigger if exists contact_views_updated_at on public.contact_views;
create trigger contact_views_updated_at before update on public.contact_views
  for each row execute function public.set_updated_at();

alter table public.tags enable row level security;
alter table public.contact_tags enable row level security;
alter table public.custom_fields enable row level security;
alter table public.contact_field_values enable row level security;
alter table public.contact_views enable row level security;
alter table public.contact_merges enable row level security;
alter table public.contact_handles enable row level security;

-- A row of a contact is readable exactly when the contact is (contacts' own policies apply to
-- the inner select).
drop policy if exists contact_tags_read on public.contact_tags;
create policy contact_tags_read on public.contact_tags for select to authenticated
  using (contact_id in (select c.id from public.contacts c));
drop policy if exists contact_field_values_read on public.contact_field_values;
create policy contact_field_values_read on public.contact_field_values for select
  to authenticated using (contact_id in (select c.id from public.contacts c));
drop policy if exists contact_handles_read on public.contact_handles;
create policy contact_handles_read on public.contact_handles for select to authenticated
  using (contact_id in (select c.id from public.contacts c));
drop policy if exists contact_merges_admin_read on public.contact_merges;
create policy contact_merges_admin_read on public.contact_merges for select to authenticated
  using ((select public.is_admin()));
drop policy if exists tags_read on public.tags;
create policy tags_read on public.tags for select to authenticated
  using (exists (select 1 from public.contacts c));
drop policy if exists custom_fields_read on public.custom_fields;
create policy custom_fields_read on public.custom_fields for select to authenticated
  using (exists (select 1 from public.contacts c));
drop policy if exists contact_views_own_read on public.contact_views;
create policy contact_views_own_read on public.contact_views for select to authenticated
  using (owner_id = (select auth.uid()));

revoke all on public.tags, public.contact_tags, public.custom_fields, public.contact_field_values,
  public.contact_views, public.contact_merges, public.contact_handles from anon;
revoke insert, update, delete, truncate, references, trigger
  on public.tags, public.contact_tags, public.custom_fields, public.contact_field_values,
    public.contact_views, public.contact_merges, public.contact_handles from authenticated;
grant select on public.tags, public.contact_tags, public.custom_fields,
  public.contact_field_values, public.contact_views, public.contact_merges,
  public.contact_handles to authenticated;
grant all on public.tags, public.contact_tags, public.custom_fields, public.contact_field_values,
  public.contact_views, public.contact_merges, public.contact_handles to service_role;
