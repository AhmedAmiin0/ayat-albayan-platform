-- Agora as the third classroom engine (docs/81), beside the two LiveKit servers of 20261229000700.
--   * integration_secret_key_ok: the list of 20261229000700 plus Agora's three secrets.
--   * room_servers: a room may be on Agora, and may have opened there. One that left Agora for
--     LiveKit keeps opened_on = 'agora'.
--   * setting classroom_agora_hours (40): never over a stored choice.
--   * agora_seats: one row per join. Agora knows a person only by a number, so this is where the
--     name, the role and the right to share live.
--   * agora_stays: one row per leave notification of Agora, with the seconds it counted for that
--     number; a shared screen is a second number, so it counts too, as Agora bills it.
-- Nothing changes until an admin saves AGORA_* and chooses Agora. Expand-only and re-runnable.
--
-- MANUAL ROLLBACK (after the code rollback): drop function public.agora_usage(); drop table
-- public.agora_stays, public.agora_seats; delete the settings row; set server and opened_on of the
-- 'agora' rows of room_servers to 'local' and restore its two checks and the secret list of
-- 20261229000700.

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
    'LIVEKIT_CLOUD_API_KEY', 'LIVEKIT_CLOUD_API_SECRET',
    'AGORA_APP_CERTIFICATE', 'AGORA_CUSTOMER_SECRET', 'AGORA_WEBHOOK_SECRET'
  ]);
$$;

revoke execute on function public.integration_secret_key_ok(text) from public, anon, authenticated;
grant execute on function public.integration_secret_key_ok(text) to service_role;

alter table public.room_servers drop constraint if exists room_servers_server_check;
alter table public.room_servers add constraint room_servers_server_check
  check (server in ('cloud', 'local', 'agora')) not valid;
alter table public.room_servers validate constraint room_servers_server_check;

alter table public.room_servers drop constraint if exists room_servers_opened_on_check;
alter table public.room_servers add constraint room_servers_opened_on_check
  check (opened_on in ('cloud', 'local', 'agora')) not valid;
alter table public.room_servers validate constraint room_servers_opened_on_check;

create index if not exists room_servers_opened_agora_idx
  on public.room_servers (pinned_at) where opened_on = 'agora';

insert into public.settings (key, value)
values ('classroom_agora_hours', '40'::jsonb)
on conflict (key) do nothing;

-- joined_at is Agora's join notification of `uid`, not our own admission: a notification of a join
-- carries no duration, and the first leave may come an hour later. Without this stamp three rooms
-- in their first lesson would look unheard, nobody would count before leaving, and a seat whose
-- browser never connected could not be told from a person inside. It costs one update by primary
-- key per join.
create table if not exists public.agora_seats (
  uid bigint primary key check (uid between 1 and 2147483647),
  screen_uid bigint not null unique check (screen_uid between 1 and 2147483647),
  room text not null check (char_length(room) between 1 and 200),
  identity text not null check (char_length(identity) between 1 and 64),
  name text not null check (char_length(name) <= 200),
  role text not null
    check (role in ('teacher', 'admin', 'assistant', 'sales', 'guest', 'guardian')),
  share_allowed boolean not null default false,
  screen_kind text check (screen_kind in ('screen', 'board')),
  admitted_at timestamptz not null default now(),
  joined_at timestamptz,
  removed_at timestamptz,
  check (uid <> screen_uid)
);
-- People of a room, and one of them by identity (a removal, a share).
create index if not exists agora_seats_room_identity_idx
  on public.agora_seats (room, identity);
create index if not exists agora_seats_joined_idx
  on public.agora_seats (joined_at) where joined_at is not null;

-- notice_id is Agora's id of the notification: it sends one again when our answer is late. The uid
-- has no foreign key, so a leave is counted whatever became of its seat.
create table if not exists public.agora_stays (
  notice_id text primary key check (char_length(notice_id) between 1 and 200),
  room text not null check (char_length(room) between 1 and 200),
  uid bigint not null,
  seconds integer not null check (seconds >= 0),
  left_at timestamptz not null
);
create index if not exists agora_stays_left_idx on public.agora_stays (left_at);
create index if not exists agora_stays_uid_idx on public.agora_stays (uid, left_at);

-- The API only (service role): no policy, so no client reads or writes them.
alter table public.agora_seats enable row level security;
alter table public.agora_stays enable row level security;
revoke all on public.agora_seats, public.agora_stays from anon, authenticated;
grant select, insert, update, delete on public.agora_seats, public.agora_stays to service_role;

-- One row: this UTC month's participant minutes on Agora, and «unheard». The minutes are every stay
-- that ended this month (its part in this month, rounded up to a whole minute, so the limit comes
-- slightly early) and everyone inside now: joined, not left since, four hours at most in case the
-- leave was lost. A shared screen counts once it ends. «unheard» is the rule of room_server_state
-- for Agora: at least three rooms opened there, each more than ten minutes ago, since the latest of
-- a week ago, the start of the month and the newest join or leave it told us of (a minute of slack:
-- it sends whole seconds from its own clock). Then its hours are not being counted.
create or replace function public.agora_usage()
  returns table (used_minutes integer, unheard boolean)
  language sql stable set search_path = '' as $$
  with month as (
    select date_trunc('month', now() at time zone 'utc') at time zone 'utc' as starts
  ), stays as (
    select greatest(s.left_at - s.seconds * interval '1 second', m.starts) as from_at,
      s.left_at as to_at
    from public.agora_stays s cross join month m
    where s.left_at > date_trunc('month', now() at time zone 'utc') at time zone 'utc'
    union all
    select greatest(a.joined_at, m.starts),
      least(now(), a.removed_at, a.joined_at + interval '4 hours')
    from public.agora_seats a cross join month m
    where a.joined_at > date_trunc('month', now() at time zone 'utc') at time zone 'utc'
        - interval '4 hours'
      and not exists (
        select from public.agora_stays s where s.uid = a.uid and s.left_at >= a.joined_at)
  ), heard as (
    select greatest(now() - interval '7 days', m.starts,
      (select max(a.joined_at) from public.agora_seats a) + interval '1 minute',
      (select max(s.left_at) from public.agora_stays s) + interval '1 minute') as since
    from month m
  )
  select
    (select coalesce(sum(ceil(extract(epoch from t.to_at - t.from_at) / 60)), 0)::integer
      from stays t where t.to_at > t.from_at),
    (select count(*) >= 3 from public.room_servers r cross join heard h
      where r.opened_on = 'agora'
        and r.pinned_at > h.since
        and r.pinned_at < now() - interval '10 minutes');
$$;

revoke execute on function public.agora_usage() from public, anon, authenticated;
grant execute on function public.agora_usage() to service_role;
