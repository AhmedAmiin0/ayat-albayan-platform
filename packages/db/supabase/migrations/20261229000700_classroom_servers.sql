-- Two LiveKit servers (docs/80): LiveKit Cloud up to a monthly hour limit, then our own server.
--   * integration_secret_key_ok: the list of migration 20261106001500 plus the two cloud secrets.
--   * settings classroom_server ('auto') and classroom_cloud_hours (82): never over a stored choice.
--   * room_servers: the server each room opened on. People on two servers never meet, so every
--     join of a room reads it.
--   * livekit_cloud_sessions: one row per connection to LiveKit Cloud, from its webhooks. LiveKit
--     bills each participant's connected minutes per UTC calendar month.
-- Nothing changes until LIVEKIT_CLOUD_* are set in «التكاملات». Expand-only and re-runnable.
--
-- MANUAL ROLLBACK: drop function public.room_server_state(text); drop table
-- public.livekit_cloud_sessions, public.room_servers; delete the two settings rows.

set local lock_timeout = '5s';

create or replace function public.integration_secret_key_ok(p_key text) returns boolean
  language sql immutable set search_path = '' as $$
  select p_key = any (array[
    'WA_ACCESS_TOKEN', 'WA_APP_SECRET', 'WA_VERIFY_TOKEN', 'WA_CHAT_ACCESS_TOKEN', 'WA_CHAT_APP_SECRET',
    'LIVEKIT_API_KEY', 'LIVEKIT_API_SECRET', 'EXPO_ACCESS_TOKEN', 'WEB_PUSH_VAPID_PRIVATE_KEY',
    'KAPSO_API_KEY', 'KAPSO_WEBHOOK_SECRET', 'GOOGLE_CLIENT_SECRET',
    'WACRM_API_KEY', 'WACRM_WEBHOOK_SECRET', 'CALLS_TURN_SECRET',
    'STRIPE_API_KEY', 'STRIPE_WEBHOOK_SECRET', 'GIPHY_API_KEY',
    'EVOLUTION_API_KEY', 'MINIO_SECRET_KEY',
    'LIVEKIT_CLOUD_API_KEY', 'LIVEKIT_CLOUD_API_SECRET'
  ]);
$$;

revoke execute on function public.integration_secret_key_ok(text) from public, anon, authenticated;
grant execute on function public.integration_secret_key_ok(text) to service_role;

insert into public.settings (key, value)
values ('classroom_server', '"auto"'::jsonb), ('classroom_cloud_hours', '82'::jsonb)
on conflict (key) do nothing;

create table if not exists public.room_servers (
  room text primary key check (char_length(room) between 1 and 200),
  server text not null check (server in ('cloud', 'local')),
  pinned_at timestamptz not null default now()
);
create index if not exists room_servers_cloud_pinned_idx
  on public.room_servers (pinned_at) where server = 'cloud';

create table if not exists public.livekit_cloud_sessions (
  sid text primary key check (char_length(sid) between 1 and 200),
  room text not null check (char_length(room) between 1 and 200),
  joined_at timestamptz not null,
  left_at timestamptz
);
create index if not exists livekit_cloud_sessions_joined_idx
  on public.livekit_cloud_sessions (joined_at);
create index if not exists livekit_cloud_sessions_open_idx
  on public.livekit_cloud_sessions (room) where left_at is null;

-- The API only (service role): no policy, so no client reads or writes them.
alter table public.room_servers enable row level security;
alter table public.livekit_cloud_sessions enable row level security;
revoke all on public.room_servers, public.livekit_cloud_sessions from anon, authenticated;
grant select, insert, update, delete on public.room_servers, public.livekit_cloud_sessions
  to service_role;

-- One row: the room's server (null before its first join), this UTC month's participant minutes
-- (each stay rounded up, as LiveKit bills it; a stay that never got its leave counts four hours at
-- most), and «unheard»: three rooms opened on LiveKit Cloud this week, none in the last ten
-- minutes, and not one webhook, so its hours are not being counted.
create or replace function public.room_server_state(p_room text)
  returns table (server text, pinned_at timestamptz, used_minutes integer, unheard boolean)
  language sql stable set search_path = '' as $$
  with month as (
    select date_trunc('month', now() at time zone 'utc') at time zone 'utc' as starts
  ), stays as (
    select greatest(s.joined_at, m.starts) as from_at,
      coalesce(s.left_at, least(now(), s.joined_at + interval '4 hours')) as to_at
    from public.livekit_cloud_sessions s cross join month m
    where s.joined_at > m.starts - interval '1 day'
  )
  select
    (select r.server from public.room_servers r where r.room = p_room),
    (select r.pinned_at from public.room_servers r where r.room = p_room),
    (select coalesce(sum(ceil(extract(epoch from t.to_at - t.from_at) / 60)), 0)::integer
      from stays t where t.to_at > t.from_at),
    (select count(*) >= 3 from public.room_servers r
      where r.server = 'cloud'
        and r.pinned_at between now() - interval '7 days' and now() - interval '10 minutes')
    and not exists (select 1 from public.livekit_cloud_sessions s
      where s.joined_at > now() - interval '7 days');
$$;

revoke execute on function public.room_server_state(text) from public, anon, authenticated;
grant execute on function public.room_server_state(text) to service_role;
