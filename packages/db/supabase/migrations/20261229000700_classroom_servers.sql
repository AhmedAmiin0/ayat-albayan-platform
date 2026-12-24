-- Two LiveKit servers (docs/80): LiveKit Cloud up to a monthly hour limit, then our own server.
--   * integration_secret_key_ok: the list of migration 20261106001500 plus the two cloud secrets.
--   * settings classroom_server ('auto') and classroom_cloud_hours (82): never over a stored choice.
--   * room_servers: the server each room opened on. People on two servers never meet, so every
--     join of a room reads it.
--   * livekit_cloud_tokens: one row per join token given for LiveKit Cloud. A token nobody got in
--     with is how a join that fails there, or a webhook that stopped, is noticed.
--   * livekit_cloud_sessions: one row per connection to LiveKit Cloud, from its webhooks. LiveKit
--     bills each participant's connected minutes per UTC calendar month.
-- Nothing changes until LIVEKIT_CLOUD_* are set in «التكاملات». Expand-only and re-runnable.
--
-- MANUAL ROLLBACK: drop function public.room_server_state(text, text); drop table
-- public.livekit_cloud_sessions, public.livekit_cloud_tokens, public.room_servers; delete the two
-- settings rows.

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

-- `person` is a hash of who asked: the same at each of their joins, and it names nobody.
create table if not exists public.livekit_cloud_tokens (
  id bigint generated always as identity primary key,
  room text not null check (char_length(room) between 1 and 200),
  person text not null check (char_length(person) between 1 and 64),
  given_at timestamptz not null default now()
);
create index if not exists livekit_cloud_tokens_given_idx on public.livekit_cloud_tokens (given_at);
create index if not exists livekit_cloud_tokens_room_idx
  on public.livekit_cloud_tokens (room, given_at);

create table if not exists public.livekit_cloud_sessions (
  sid text primary key check (char_length(sid) between 1 and 200),
  room text not null check (char_length(room) between 1 and 200),
  joined_at timestamptz not null,
  left_at timestamptz
);
create index if not exists livekit_cloud_sessions_joined_idx
  on public.livekit_cloud_sessions (joined_at);
create index if not exists livekit_cloud_sessions_room_idx
  on public.livekit_cloud_sessions (room, joined_at);

-- The API only (service role): no policy, so no client reads or writes them.
alter table public.room_servers enable row level security;
alter table public.livekit_cloud_tokens enable row level security;
alter table public.livekit_cloud_sessions enable row level security;
revoke all on public.room_servers, public.livekit_cloud_tokens, public.livekit_cloud_sessions
  from anon, authenticated;
grant select, insert, update, delete
  on public.room_servers, public.livekit_cloud_tokens, public.livekit_cloud_sessions
  to service_role;

-- What decides the server of p_person's join to p_room, in one row:
--   server          the room's server; null before its first join.
--   used_minutes    this UTC month's participant minutes. LiveKit bills seconds; each stay is
--                   rounded up here so the count errs before the free plan's end, not after. A stay
--                   that never got its leave counts four hours at most.
--   unheard         three rooms were given tokens this week, over ten minutes ago, and nobody was
--                   heard joining any room since: the webhook, or LiveKit Cloud itself, has stopped.
--                   A token outlives its room's move to our server, so moving does not hide it.
--   tried           this person had a token here in the last 15 minutes and nobody got in since.
--                   Two devices of one person count as one.
--   others_waiting  someone else had their first one: they may still be on the device check. A
--                   second one means they fail as well.
--   just_left       someone left in the last two minutes: their app may be reconnecting by itself.
--   quiet           no token and no leave here for 15 minutes.
-- LiveKit sends whole seconds, so a join may look up to a second older than its own token: two
-- seconds of slack.
create or replace function public.room_server_state(p_room text, p_person text)
  returns table (server text, used_minutes integer, unheard boolean, tried boolean,
    others_waiting boolean, just_left boolean, quiet boolean)
  language sql stable set search_path = '' as $$
  with month as (
    select date_trunc('month', now() at time zone 'utc') at time zone 'utc' as starts
  ), stays as (
    select greatest(s.joined_at, m.starts) as from_at,
      coalesce(s.left_at, least(now(), s.joined_at + interval '4 hours')) as to_at
    from public.livekit_cloud_sessions s cross join month m
    where s.joined_at > m.starts - interval '1 day'
  ), heard as (
    select
      coalesce((select max(s.joined_at) from public.livekit_cloud_sessions s),
        '-infinity'::timestamptz) + interval '2 seconds' as anywhere,
      coalesce((select max(s.joined_at) from public.livekit_cloud_sessions s
        where s.room = p_room), '-infinity'::timestamptz) + interval '2 seconds' as here
  ), unused as (
    select t.person, count(*) as tokens
    from public.livekit_cloud_tokens t cross join heard h
    where t.room = p_room and t.given_at > now() - interval '15 minutes' and t.given_at > h.here
    group by t.person
  )
  select
    (select r.server from public.room_servers r where r.room = p_room),
    (select coalesce(sum(ceil(extract(epoch from t.to_at - t.from_at) / 60)), 0)::integer
      from stays t where t.to_at > t.from_at),
    (select count(distinct t.room) >= 3
      from public.livekit_cloud_tokens t cross join heard h
      where t.given_at between now() - interval '7 days' and now() - interval '10 minutes'
        and t.given_at > h.anywhere),
    exists (select 1 from unused u where u.person = p_person),
    exists (select 1 from unused u where u.person <> p_person and u.tokens = 1),
    exists (select 1 from public.livekit_cloud_sessions s
      where s.room = p_room and s.left_at > now() - interval '2 minutes'),
    not exists (select 1 from public.livekit_cloud_tokens t
      where t.room = p_room and t.given_at > now() - interval '15 minutes')
    and not exists (select 1 from public.livekit_cloud_sessions s
      where s.room = p_room and s.left_at > now() - interval '15 minutes');
$$;

revoke execute on function public.room_server_state(text, text) from public, anon, authenticated;
grant execute on function public.room_server_state(text, text) to service_role;
