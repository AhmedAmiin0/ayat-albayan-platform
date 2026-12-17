-- Versioned price lists (docs/71 Part 4, R-SUB-01). Each row is one published SAR price table,
-- parsed by priceTableSchema in @ab/money; the highest version is current. A version is never
-- edited or deleted (trigger), so a student pinned to it keeps its prices until an admin moves
-- the student (change plan). publish_price_list takes the next number under a lock, is
-- idempotent on client_request_id (rule 8) and enqueues pricing.price_list_published in the
-- same transaction, so the event exists iff the version does.
-- RLS on, no client grants: only the API (service role) reads and writes. Times UTC.
-- Idempotent, expand-only.

set local lock_timeout = '5s';

create table if not exists public.price_lists (
  id uuid primary key default gen_random_uuid(),
  version int not null unique,
  data jsonb not null,
  published_at timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null,
  note text,
  client_request_id uuid unique,
  constraint price_lists_shape_check check (
    version > 0
    and jsonb_typeof(data) = 'object'
    and char_length(coalesce(note, '')) <= 500
  )
);

comment on table public.price_lists is
  'Published price tables (docs/71 Part 4): append-only, the highest version is current.';

create index if not exists price_lists_created_by_idx on public.price_lists (created_by);

alter table public.price_lists enable row level security;
revoke all on public.price_lists from anon, authenticated;

create or replace function public.price_lists_append_only() returns trigger
  language plpgsql set search_path = '' as $$
begin
  -- The one allowed change: a deleted profile's id cleared by its foreign key.
  if tg_op = 'UPDATE' and new.created_by is null
     and to_jsonb(new) - 'created_by' = to_jsonb(old) - 'created_by' then
    return new;
  end if;
  raise exception 'price_list_immutable: a published price list is never changed'
    using errcode = '23514';
end $$;

drop trigger if exists price_lists_append_only on public.price_lists;
create trigger price_lists_append_only before update or delete on public.price_lists
  for each row execute function public.price_lists_append_only();
drop trigger if exists price_lists_no_truncate on public.price_lists;
create trigger price_lists_no_truncate before truncate on public.price_lists
  for each statement execute function public.price_lists_append_only();

-- v1 is catalog.ts as it was before prices were versioned (PRICE_TABLE_V1; a test pins this).
insert into public.price_lists (version, data, note)
values (1, '{"tiers":[{"id":"starter","lessons":8,"base":{"30":90,"45":120,"60":160}},{"id":"standard","popular":true,"lessons":12,"base":{"30":135,"45":180,"60":235}},{"id":"premium","lessons":16,"base":{"30":175,"45":240,"60":315}},{"id":"bulk","featured":true,"lessons":28,"base":{"30":275,"45":385,"60":495}}],"weekly":{"lessons":4,"duration":90,"base":{"30":45,"45":60,"60":80,"90":145}},"monthly":{"lessons":20,"base":{"30":210,"45":285,"60":375}}}'::jsonb, 'v1')
on conflict (version) do nothing;

alter table public.students
  add column if not exists price_list_id uuid references public.price_lists (id);
alter table public.subscriptions
  add column if not exists price_list_id uuid references public.price_lists (id);

create index if not exists students_price_list_idx on public.students (price_list_id);
create index if not exists subscriptions_price_list_idx on public.subscriptions (price_list_id);

-- A backfill is not an edit: updated_at keeps its meaning for the readers that sort by it.
alter table public.students disable trigger students_updated_at;
alter table public.subscriptions disable trigger subscriptions_updated_at;

-- Every student who has paid (a positive payment, as StudentStatusRepo.hasPositivePayment) keeps
-- today's prices: pinned to v1. Others pin on their first package.
update public.students st set price_list_id = v1.id
from public.price_lists v1
where v1.version = 1 and st.price_list_id is null
  and exists (select 1 from public.payments p
              join public.subscriptions s on s.id = p.subscription_id
              where s.student_id = st.id and p.kind = 'payment' and p.amount > 0);

-- Every package so far was priced from the code catalog, which is v1; its stored price and
-- price_source stay the money truth, the id only records which version that was.
update public.subscriptions s set price_list_id = v1.id
from public.price_lists v1
where v1.version = 1 and s.price_list_id is null;

alter table public.students enable trigger students_updated_at;
alter table public.subscriptions enable trigger subscriptions_updated_at;

create or replace function public.publish_price_list(
  p_data jsonb, p_note text, p_actor uuid, p_request uuid, p_based_on uuid
) returns public.price_lists
  language plpgsql security definer set search_path = '' as $$
declare v_row public.price_lists;
begin
  -- Two publishes at once would read the same max(version): the second waits here.
  perform pg_advisory_xact_lock(hashtextextended('ab:price-list-publish', 0));
  select * into v_row from public.price_lists where client_request_id = p_request;
  if found then
    return v_row;
  end if;
  -- A draft is a copy of the version it was opened on: publishing it over a newer one would
  -- silently undo that version's prices.
  if p_based_on is distinct from (select id from public.price_lists order by version desc limit 1)
  then
    raise exception 'price_list_stale' using errcode = 'P0001';
  end if;
  insert into public.price_lists (version, data, created_by, note, client_request_id)
  values ((select coalesce(max(version), 0) + 1 from public.price_lists),
          p_data, p_actor, nullif(btrim(p_note), ''), p_request)
  returning * into v_row;
  perform public.enqueue_domain_event('pricing.price_list_published',
                                      jsonb_build_object('price_list_id', v_row.id));
  return v_row;
end $$;

revoke execute on function public.publish_price_list(jsonb, text, uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.publish_price_list(jsonb, text, uuid, uuid, uuid) to service_role;

-- pricing.manage (publish a version, change a student's plan) is the system admin's only, as in
-- the catalog: the admin holds every grantable key whatever its rows say, and gets the row so the
-- seed test reads it.
insert into public.role_permissions (role_id, permission)
select r.id, 'pricing.manage' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;

-- MANUAL ROLLBACK (only after the code rollback):
--   delete from public.role_permissions where permission = 'pricing.manage';
--   drop function public.publish_price_list(jsonb, text, uuid, uuid, uuid);
--   alter table public.subscriptions drop column price_list_id;
--   alter table public.students drop column price_list_id;
--   drop table public.price_lists; drop function public.price_lists_append_only();
