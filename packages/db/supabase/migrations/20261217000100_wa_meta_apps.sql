-- Reusable Meta app settings for numbers (docs/71 part 1). A wa_meta_apps row holds what every number
-- of one Meta app shares (app id, API version, business id); its app secret, webhook verify token and
-- system-user token live in Vault as 'wa_meta_app:<id>:<name>', never in the row. A number links to
-- one app through wa_numbers.meta_app_id; a value saved on the number itself still wins (the API).
-- Expand only: no app row is inserted and no number is linked. Service role only for every function;
-- none returns a value except wa_meta_app_secret_read and wa_number_access_tokens (the API's
-- in-memory line config and the token-expiry job). Idempotent.

set local lock_timeout = '5s';

create table if not exists public.wa_meta_apps (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(btrim(label)) between 1 and 60),
  business_id text check (business_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  app_id text not null check (app_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  api_version text not null check (api_version ~ '^v[0-9]{2}\.[0-9]$'),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

drop trigger if exists wa_meta_apps_updated_at on public.wa_meta_apps;
create trigger wa_meta_apps_updated_at before update on public.wa_meta_apps
  for each row execute function public.set_updated_at();

-- RLS (rule 9): admins read; only the API (service role) writes, like wa_numbers.
alter table public.wa_meta_apps enable row level security;
drop policy if exists wa_meta_apps_admin_read on public.wa_meta_apps;
create policy wa_meta_apps_admin_read on public.wa_meta_apps for select to authenticated
  using (public.is_admin());
revoke all on public.wa_meta_apps from anon;
revoke insert, update, delete, truncate, references, trigger on public.wa_meta_apps
  from authenticated;

-- restrict: an app with linked numbers cannot be deleted (the API answers 409 meta_app_in_use).
alter table public.wa_numbers add column if not exists meta_app_id uuid
  references public.wa_meta_apps (id) on delete restrict;
create index if not exists wa_numbers_meta_app_id_idx on public.wa_numbers (meta_app_id)
  where meta_app_id is not null;

create or replace function public.wa_meta_app_secret_name_ok(p_name text) returns boolean
  language sql immutable set search_path = '' as $$
  select p_name = any (array['app_secret', 'verify_token', 'access_token']);
$$;

-- Raises unless the app exists and the name is known; returns the Vault name.
create or replace function public.wa_meta_app_secret_vault_name(p_id uuid, p_name text) returns text
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.wa_meta_app_secret_name_ok(p_name) then
    raise exception 'unknown meta app secret name' using errcode = '22023';
  end if;
  if p_id is null or not exists (select 1 from public.wa_meta_apps a where a.id = p_id) then
    raise exception 'unknown meta app' using errcode = '22023';
  end if;
  return 'wa_meta_app:' || p_id::text || ':' || p_name;
end;
$$;

-- Create or replace one secret. Never returns or logs the value.
create or replace function public.wa_meta_app_secret_set(p_id uuid, p_name text, p_value text)
  returns void
  language plpgsql security definer set search_path = '' as $$
declare
  v_name text := public.wa_meta_app_secret_vault_name(p_id, p_name);
  existing uuid;
begin
  if p_value is null or btrim(p_value) = '' or octet_length(p_value) > 4096 then
    raise exception 'invalid meta app secret value' using errcode = '22023';
  end if;
  -- A concurrent wa_meta_app_delete waits for this write (then removes the entry) or wins and this
  -- one fails: never an orphaned credential. Two sets of one name queue instead of colliding.
  perform 1 from public.wa_meta_apps a where a.id = p_id for share;
  if not found then
    raise exception 'unknown meta app' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_name));
  select id into existing from vault.secrets where name = v_name;
  if existing is null then
    perform vault.create_secret(p_value, v_name, 'Meta app credential (admin, «إعدادات فيسبوك»)');
  else
    perform vault.update_secret(existing, p_value);
  end if;
end;
$$;

-- Remove one secret. True when there was one.
create or replace function public.wa_meta_app_secret_clear(p_id uuid, p_name text) returns boolean
  language plpgsql security definer set search_path = '' as $$
declare
  v_name text := public.wa_meta_app_secret_vault_name(p_id, p_name);
  n int;
begin
  delete from vault.secrets where name = v_name;
  get diagnostics n = row_count;
  return n > 0;
end;
$$;

-- Which secrets are set and when, for every existing app: NO values (the has_<name> flags).
create or replace function public.wa_meta_app_secret_status()
  returns table (meta_app_id uuid, name text, updated_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select a.id, split_part(s.name, ':', 3), s.updated_at
  from vault.secrets s
  join public.wa_meta_apps a
    on s.name = 'wa_meta_app:' || a.id::text || ':' || split_part(s.name, ':', 3)
  where s.name like 'wa_meta_app:%'
    and public.wa_meta_app_secret_name_ok(split_part(s.name, ':', 3));
$$;

-- The decrypted values of the given apps in one call (the line config reads every linked app once).
create or replace function public.wa_meta_app_secret_read(p_ids uuid[])
  returns table (meta_app_id uuid, name text, value text)
  language sql stable security definer set search_path = '' as $$
  select a.id, split_part(s.name, ':', 3), s.decrypted_secret
  from public.wa_meta_apps a
  join vault.decrypted_secrets s
    on s.name = 'wa_meta_app:' || a.id::text || ':' || split_part(s.name, ':', 3)
  where a.id = any (p_ids)
    and s.name like 'wa_meta_app:%'
    and public.wa_meta_app_secret_name_ok(split_part(s.name, ':', 3));
$$;

-- Every number's OWN access token in one call (the token-expiry job and the app check).
-- p_ids null = every number.
create or replace function public.wa_number_access_tokens(p_ids uuid[])
  returns table (number_id uuid, value text)
  language sql stable security definer set search_path = '' as $$
  select n.id, s.decrypted_secret
  from public.wa_numbers n
  join vault.decrypted_secrets s on s.name = 'wa_number:' || n.id::text || ':access_token'
  where p_ids is null or n.id = any (p_ids);
$$;

-- Delete an app and its Vault entries together. False = missing. A linked number makes the delete
-- raise 23503 (on delete restrict), so nothing is removed.
create or replace function public.wa_meta_app_delete(p_id uuid) returns boolean
  language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  delete from public.wa_meta_apps where id = p_id;
  get diagnostics n = row_count;
  if n = 0 then
    return false;
  end if;
  delete from vault.secrets where name in (
    'wa_meta_app:' || p_id::text || ':app_secret',
    'wa_meta_app:' || p_id::text || ':verify_token',
    'wa_meta_app:' || p_id::text || ':access_token'
  );
  return true;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'wa_meta_app_secret_name_ok(text)', 'wa_meta_app_secret_vault_name(uuid, text)',
    'wa_meta_app_secret_set(uuid, text, text)', 'wa_meta_app_secret_clear(uuid, text)',
    'wa_meta_app_secret_status()', 'wa_meta_app_secret_read(uuid[])',
    'wa_number_access_tokens(uuid[])', 'wa_meta_app_delete(uuid)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- MANUAL ROLLBACK (only after the code rollback):
--   delete from vault.secrets where name like 'wa_meta_app:%';
--   drop function public.wa_meta_app_delete(uuid), public.wa_number_access_tokens(uuid[]),
--     public.wa_meta_app_secret_read(uuid[]), public.wa_meta_app_secret_status(),
--     public.wa_meta_app_secret_clear(uuid, text), public.wa_meta_app_secret_set(uuid, text, text),
--     public.wa_meta_app_secret_vault_name(uuid, text), public.wa_meta_app_secret_name_ok(text);
--   alter table public.wa_numbers drop column meta_app_id;
--   drop table public.wa_meta_apps;
