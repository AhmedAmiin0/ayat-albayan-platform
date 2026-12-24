-- Every given number's decrypted values in one call, for the API's in-memory line config only
-- (service role). NumbersConfig refreshes each minute in every process and read one number at a
-- time (wa_number_secret_read, 20261106000700), the defaults twice. Same names and same rule:
-- only a number that exists, only its own secrets.
create or replace function public.wa_number_secret_read_many(p_ids uuid[])
returns table (number_id uuid, name text, value text)
  language sql stable security definer set search_path = '' as $$
  select n.id, split_part(s.name, ':', 3), s.decrypted_secret
  from public.wa_numbers n
  join vault.decrypted_secrets s on s.name in (
    'wa_number:' || n.id::text || ':access_token',
    'wa_number:' || n.id::text || ':app_secret',
    'wa_number:' || n.id::text || ':evolution_token',
    'wa_number:' || n.id::text || ':evolution_cloud_token',
    'wa_number:' || n.id::text || ':evolution_proxy_password'
  )
  where n.id = any (p_ids);
$$;

revoke execute on function public.wa_number_secret_read_many(uuid[]) from public, anon, authenticated;
grant execute on function public.wa_number_secret_read_many(uuid[]) to service_role;
