-- The worker lease (docs/09 «Worker handover»): exactly one worker process runs the background jobs.
-- A deploy starts the new worker beside the old one; it waits here until the old one, after its runs in
-- flight, lets the lease go (or a lease nobody renews expires), so two workers never both run jobs.
--
-- worker_lease: one row (id 1), the holder (a random id per process) and when its lease ends; no row =
-- free. API-only (service role): RLS on with no policy, no grant to anon / authenticated.
-- take_worker_lease: takes the lease, or renews it for its holder, in one statement: the conditional
-- upsert is atomic, so of two workers racing for it one gets null. Times come from the database clock
-- only (clock_timestamp: the call's own instant), never a caller's.
-- release_worker_lease: deletes the row only for its holder, so a late release never frees a lease
-- another worker has taken since.
--
-- Expand-only: the previous API never reads them.
-- Rollback: drop function public.release_worker_lease(uuid); drop function public.take_worker_lease(uuid, int);
--           drop table public.worker_lease;

create table if not exists public.worker_lease (
  id smallint primary key default 1 check (id = 1),
  holder uuid not null,
  expires_at timestamptz not null
);
alter table public.worker_lease enable row level security;
revoke all on table public.worker_lease from anon, authenticated;
comment on table public.worker_lease is
  'The one worker allowed to run background jobs (docs/09 «Worker handover»). API (service role) only.';

-- Returns the new end of the lease, or null when another worker holds one that has not expired.
create or replace function public.take_worker_lease(p_holder uuid, p_ttl_ms int) returns timestamptz
  language plpgsql security definer set search_path = '' as $$
declare
  v_now timestamptz := clock_timestamp();
  v_until timestamptz;
begin
  if p_holder is null or p_ttl_ms is null or p_ttl_ms not between 1000 and 300000 then
    raise exception 'take_worker_lease: bad arguments';
  end if;
  insert into public.worker_lease as l (id, holder, expires_at)
  values (1, p_holder, v_now + make_interval(secs => p_ttl_ms / 1000.0))
  on conflict (id) do update set holder = excluded.holder, expires_at = excluded.expires_at
    where l.holder = excluded.holder or l.expires_at < v_now
  returning l.expires_at into v_until;
  return v_until;
end
$$;

create or replace function public.release_worker_lease(p_holder uuid) returns void
  language sql security definer set search_path = '' as $$
  delete from public.worker_lease where id = 1 and holder = p_holder;
$$;

revoke all on function public.take_worker_lease(uuid, int) from public, anon, authenticated;
grant execute on function public.take_worker_lease(uuid, int) to service_role;
revoke all on function public.release_worker_lease(uuid) from public, anon, authenticated;
grant execute on function public.release_worker_lease(uuid) to service_role;
