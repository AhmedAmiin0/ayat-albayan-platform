-- A token FCM reports DeviceNotRegistered stays muted until the phone shows a new device (R-MOB-01).
-- Every app start re-claims the same Expo token: its string survives restarts, reinstalls and FCM
-- token refreshes, and migration 20261122000200 renewed created_at on each claim, so the receipts
-- job's «bound before the push» guard skipped the delete; a delete that did land was undone by the
-- next start. The API now marks the binding (unregistered_at) instead, skips marked bindings, and
-- this function clears the mark (and renews created_at) only on a «fresh» claim: no device key
-- proved the device, another auth session, or another FCM / APNs token behind the Expo token.
-- device_fp is that token's sha256, computed by the API: the same Expo token can stand for a
-- refreshed FCM token (Expo maps it again on each getExpoPushTokenAsync), so the fingerprint, not
-- the string, tells a working phone from a dead one.
--
-- The 'in_use' branch still returns before the upsert. Re-runnable: if not exists, drop if exists,
-- create or replace. Expand-only for the previous API: its 5 named arguments resolve to this
-- function (p_fp defaults to null), and its receipts job deletes again as before migration 200.

set local lock_timeout = '5s';

alter table public.push_device_sessions add column if not exists unregistered_at timestamptz;

alter table public.push_device_sessions
  add column if not exists device_fp text check (device_fp ~ '^[0-9a-f]{64}$');

-- Two overloads would make PostgREST's named-argument call ambiguous.
drop function if exists public.claim_push_device(text, uuid, uuid, text, text);

create or replace function public.claim_push_device(
  p_token text, p_profile uuid, p_session uuid, p_new_hash text, p_presented text default null,
  p_fp text default null
) returns text
  language plpgsql security definer set search_path = '' as $$
declare
  b public.push_device_sessions%rowtype;
  proven boolean := false;
  fresh boolean := true;
begin
  -- Serialises every claim of this token, also when it has no row yet.
  perform pg_advisory_xact_lock(hashtextextended('push_device:' || p_token, 0));
  select * into b from public.push_device_sessions where token = p_token for update;
  if found then
    -- coalesce: no key presented (null) must read as «not proven», never as unknown.
    proven := coalesce(b.device_key_hash = p_presented, false);
    if b.profile_id <> p_profile and not proven
       and exists (select 1 from public.push_live_sessions(array[b.session_id])) then
      update public.push_device_sessions set contested_at = coalesce(contested_at, now())
        where token = p_token;
      return 'in_use';
    end if;
    -- A claim that is not fresh keeps created_at, so a later receipt can still mark the binding.
    -- ponytail: a bundle that sends no fingerprint cannot show a new FCM token, so its claim clears
    -- a mark a day old (a dead phone on it is retried once a day); gone once every app sends p_fp.
    fresh := not proven or b.session_id is distinct from p_session
      or (p_fp is not null and p_fp is distinct from b.device_fp)
      or (p_fp is null and coalesce(b.unregistered_at < now() - interval '1 day', false));
  end if;
  insert into public.push_device_sessions
      (token, profile_id, session_id, device_key_hash, contested_at, device_fp)
    values (p_token, p_profile, p_session, case when proven then p_presented else p_new_hash end,
      null, p_fp)
    on conflict (token) do update set profile_id = excluded.profile_id,
      session_id = excluded.session_id, device_key_hash = excluded.device_key_hash,
      contested_at = null, device_fp = coalesce(p_fp, b.device_fp),
      unregistered_at = case when fresh then null else b.unregistered_at end,
      created_at = case when fresh then now() else b.created_at end;
  return case when proven then 'proven' else 'bound' end;
exception when foreign_key_violation then
  return 'no_session';
end $$;

revoke all on function public.claim_push_device(text, uuid, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.claim_push_device(text, uuid, uuid, text, text, text)
  to service_role;

notify pgrst, 'reload schema';

-- MANUAL ROLLBACK (only after the code rollback):
--   drop function public.claim_push_device(text, uuid, uuid, text, text, text);
--   re-run migration 20261122000200 (its create or replace function, revoke and grant);
--   alter table public.push_device_sessions drop column unregistered_at, drop column device_fp;
