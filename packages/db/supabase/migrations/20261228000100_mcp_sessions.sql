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
