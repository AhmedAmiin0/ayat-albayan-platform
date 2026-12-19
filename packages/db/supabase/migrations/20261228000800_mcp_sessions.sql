-- One revocable, expiring credential per admin. Only the API may access token digests.
create table public.mcp_sessions (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null
);
alter table public.mcp_sessions enable row level security;
revoke all on public.mcp_sessions from public, anon, authenticated;
grant select, insert, update, delete on public.mcp_sessions to service_role;

insert into public.role_permissions (role_id, permission)
select r.id, 'mcp.use' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;

-- Each way the API signs a user out (disable, password reset, sign-out) also ends the credential.
create or replace function public.revoke_user_sessions(p_user uuid) returns integer
  language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from public.mcp_sessions where profile_id = p_user;
  delete from auth.sessions where user_id = p_user;
  get diagnostics n = row_count;
  return n;
end $$;

-- A role change or a disable ends it too, so re-promoting or re-enabling never revives it.
create or replace function public.profiles_end_mcp() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  delete from public.mcp_sessions where profile_id = new.id;
  return null;
end $$;

revoke all on function public.profiles_end_mcp() from public, anon, authenticated;

drop trigger if exists profiles_end_mcp_trg on public.profiles;
create trigger profiles_end_mcp_trg after update of role, role_id, disabled_at on public.profiles
  for each row
  when (old.role is distinct from new.role or old.role_id is distinct from new.role_id
    or old.disabled_at is distinct from new.disabled_at)
  execute function public.profiles_end_mcp();
