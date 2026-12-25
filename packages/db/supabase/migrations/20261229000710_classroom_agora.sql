-- Agora as the third classroom engine (docs/82), beside the two LiveKit servers of 20261229000700.
--   * integration_secret_key_ok: the list of 20261229000700 plus Agora's three secrets.
--   * room_servers: a room may be on Agora, and may have opened there. One that left Agora for
--     LiveKit keeps opened_on = 'agora'; cloud_since says since when it is on LiveKit Cloud, and
--     room_server_state counts it from then on. agora_app_id: the Agora project it was opened in.
--     agora_closed_at: when we last put everyone out of it, from when its age starts again.
--   * setting classroom_agora_hours (40): never over a stored choice.
--   * agora_seats: one row per join. Agora knows a person only by a number, so this is where the
--     name, the role and the right to share live.
--   * agora_stays: one row per leave notification of Agora, with the seconds it counted for that
--     number; a shared screen is a second number, so it counts too, as Agora bills it.
--   * agora_event: the order of one person's joins and leaves, which Agora times in whole seconds.
-- Nothing changes until an admin saves AGORA_* and chooses Agora. Expand-only and re-runnable.
--
-- MANUAL ROLLBACK (after the code rollback): drop function public.agora_usage(),
-- public.agora_event(bigint, bigint, timestamptz); drop table public.agora_stays,
-- public.agora_seats; delete the settings row; set server and opened_on of the 'agora' rows of
-- room_servers to 'local'; restore its two checks, the secret list and room_server_state of
-- 20261229000700; on room_servers drop the columns cloud_since, agora_app_id
-- and agora_closed_at.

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

alter table public.room_servers add column if not exists agora_app_id text
  check (char_length(agora_app_id) between 1 and 64);
alter table public.room_servers add column if not exists cloud_since timestamptz;
alter table public.room_servers add column if not exists agora_closed_at timestamptz;
create index if not exists room_servers_cloud_since_idx
  on public.room_servers (cloud_since) where cloud_since is not null;

insert into public.settings (key, value)
values ('classroom_agora_hours', '40'::jsonb)
on conflict (key) do nothing;

-- joined_at is Agora's join notification of `uid`, not our own admission: a notification of a join
-- carries no duration, and the first leave may come an hour later. Without this stamp three rooms
-- in their first lesson would look unheard, nobody would count before leaving, and a seat whose
-- browser never connected could not be told from a person inside. It costs one update by primary
-- key per join.
-- retired_screens: the screen numbers a stop took from it that Agora has yet to put out. Their tokens
-- hold for hours, so the next stop or a removal asks for them again. event_seq, event_at: see
-- agora_event.
create table if not exists public.agora_seats (
  uid bigint primary key check (uid between 1 and 2147483647),
  screen_uid bigint not null unique check (screen_uid between 1 and 2147483647),
  room text not null check (char_length(room) between 1 and 200),
  identity text not null check (char_length(identity) between 1 and 64),
  name text not null check (char_length(name) <= 200),
  role text not null
    check (role in ('teacher', 'admin', 'assistant', 'sales', 'guest', 'guardian')),
  retired_screens bigint[] not null default '{}',
  share_allowed boolean not null default false,
  screen_kind text check (screen_kind in ('screen', 'board')),
  admitted_at timestamptz not null default now(),
  joined_at timestamptz,
  event_seq bigint,
  event_at timestamptz,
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

-- When a join or a leave of a seat happened, for the row it is stored in: someone who reconnects
-- leaves and joins in the same whole second, and the two may arrive the other way round. p_seq is
-- Agora's clientSeq, which grows with every event of one number. A newer event is put after the
-- last one, by a millisecond at least; the same event sent again keeps its time; an older one is
-- not `fresh`, and is put before the last one. No row: the number is no seat (a screen).
create or replace function public.agora_event(p_uid bigint, p_seq bigint, p_at timestamptz)
  returns table (happened_at timestamptz, fresh boolean)
  language plpgsql volatile set search_path = '' as $$
declare
  seen record;
  placed timestamptz;
begin
  -- Two notices of one person may be handled at once: the second waits for the first.
  select s.event_seq as last_seq, s.event_at as last_at into seen
    from public.agora_seats s where s.uid = p_uid for update;
  if not found then
    return;
  end if;
  if seen.last_seq > p_seq then
    return query select least(p_at, seen.last_at - interval '1 millisecond'), false;
    return;
  end if;
  placed := case when seen.last_seq = p_seq then seen.last_at
    else greatest(p_at, seen.last_at + interval '1 millisecond') end;
  update public.agora_seats s set event_seq = p_seq, event_at = placed where s.uid = p_uid;
  return query select placed, true;
end;
$$;

revoke execute on function public.agora_event(bigint, bigint, timestamptz)
  from public, anon, authenticated;
grant execute on function public.agora_event(bigint, bigint, timestamptz) to service_role;

-- As in 20261229000700, but «unheard» also counts a room that came to LiveKit Cloud from Agora, from
-- that move on: it uses the hours of LiveKit Cloud like one that opened there.
create or replace function public.room_server_state(p_room text)
  returns table (server text, pinned_at timestamptz, used_minutes integer, unheard boolean)
  language sql stable set search_path = '' as $$
  with month as (
    select date_trunc('month', now() at time zone 'utc') at time zone 'utc' as starts
  ), stays as (
    select greatest(s.joined_at, m.starts) as from_at,
      coalesce(s.left_at, least(now(), s.joined_at + interval '4 hours')) as to_at
    from public.livekit_cloud_sessions s cross join month m
    where s.joined_at > date_trunc('month', now() at time zone 'utc') at time zone 'utc'
      - interval '1 day'
  ), heard as (
    select greatest(now() - interval '7 days', m.starts,
      (select max(s.joined_at) from public.livekit_cloud_sessions s) + interval '1 minute') as since
    from month m
  ), on_cloud as (
    select r.pinned_at as from_at from public.room_servers r where r.opened_on = 'cloud'
    union all
    select r.cloud_since from public.room_servers r where r.cloud_since is not null
  )
  select
    (select r.server from public.room_servers r where r.room = p_room),
    (select r.pinned_at from public.room_servers r where r.room = p_room),
    (select coalesce(sum(ceil(extract(epoch from t.to_at - t.from_at) / 60)), 0)::integer
      from stays t where t.to_at > t.from_at),
    (select count(*) >= 3 from on_cloud c cross join heard h
      where c.from_at > h.since
        and c.from_at < now() - interval '10 minutes');
$$;

revoke execute on function public.room_server_state(text) from public, anon, authenticated;
grant execute on function public.room_server_state(text) to service_role;
