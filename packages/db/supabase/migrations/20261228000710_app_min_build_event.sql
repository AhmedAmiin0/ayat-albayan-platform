-- Update pushes (R-MOB-01, R-NOT-01): raising app_min_build_staff or app_min_build_family enqueues
-- app.min_build_raised {side, min_build} in the same transaction as the settings write
-- (enqueue_domain_event, migration 20261123000100); the API listener pushes every phone of that
-- app. Only a raise to a whole number above the stored one (unset or not a number counts as 0)
-- enqueues: lowering, 0 or the same value sends nothing. Dedup is the bell row keyed
-- <side>:<min_build>, so a raise repeated after a lowering pushes nobody twice (rule 8).
-- Only a write of value fires it, so a config_seed metadata upsert never does.
-- A trigger only; RLS and grants unchanged (the function is security definer, owned by postgres,
-- callable by no client). Idempotent, expand-only.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop trigger if exists settings_app_min_build_raised on public.settings;
--   drop function if exists public.enqueue_app_min_build_raised();

set local lock_timeout = '5s';

-- It runs inside the admin save (config_set): a raise here would roll the whole save back, and
-- settings_kind is lenient and not validated, so every cast waits for its type and range check.
create or replace function public.enqueue_app_min_build_raised() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_new numeric;
  v_old numeric := 0;
begin
  if jsonb_typeof(new.value) is distinct from 'number' then
    return null;
  end if;
  v_new := (new.value)::numeric;
  if tg_op = 'UPDATE' and jsonb_typeof(old.value) = 'number' then
    v_old := greatest((old.value)::numeric, 0);
  end if;
  if v_new > v_old and v_new = trunc(v_new) and v_new <= 2147483647 then
    perform public.enqueue_domain_event('app.min_build_raised', jsonb_build_object(
      'side', case new.key when 'app_min_build_staff' then 'staff'
        when 'app_min_build_family' then 'family' end,
      'min_build', v_new::int));
  end if;
  return null;
end;
$$;

revoke execute on function public.enqueue_app_min_build_raised() from public, anon, authenticated;

drop trigger if exists settings_app_min_build_raised on public.settings;
create trigger settings_app_min_build_raised
  after insert or update of value on public.settings
  for each row
  when (new.key in ('app_min_build_staff', 'app_min_build_family'))
  execute function public.enqueue_app_min_build_raised();
