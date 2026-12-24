-- Puts the saved keys of a night back into the Vault (docs/backups.md). May run again. A key that
-- stands there with another value stops it, all keys or none: the value that is overwritten is
-- gone for good. With -v replace=1 each key gets the value of the copy.
--   age -d -i <the owner's key> <name>.vault.age | psql -X -f vault-load.sql <address>
-- Through the functions of the Vault: a row of its table is locked with a key of the old project.
\set ON_ERROR_STOP on
\set SHOW_CONTEXT never
\set VERBOSITY terse

begin;

-- A database that was just restored has no worker yet. An older copy has no such table.
do $$
begin
  if to_regclass('public.worker_lease') is not null then
    if exists (
      select from public.worker_lease
      where expires_at > clock_timestamp() and holder <> '00000000-0000-0000-0000-000000000000'
    ) then
      raise exception 'a worker runs on this database: stop it first, or this is the wrong address';
    end if;
  end if;
end $$;

-- While values are read or written the words of an error can quote one. Between these parts an
-- error is one of our own sentences: they say what to do and hold no value.
\set VERBOSITY sqlstate

-- The values come as data, not in a command: commands can stand in the log of the server. No such
-- sign can stand in JSON, so a line is taken as it is.
create temp table vault_lines (n bigint generated always as identity, line text) on commit drop;
\copy vault_lines (line) from pstdin with (format csv, delimiter E'\x01', quote E'\x02')

create temp table vault_in on commit drop as
with whole as (
  select string_agg(line, E'\n' order by n)::jsonb as doc from vault_lines
)
select saved.name, saved.description, saved.secret
from whole, jsonb_to_recordset(whole.doc) as saved (name text, description text, secret text);

\set VERBOSITY terse
\if :{?replace}
\else
do $$
begin
  if exists (
    select from vault_in saved
    join vault.decrypted_secrets found on found.name = saved.name
    where found.decrypted_secret <> saved.secret
  ) then
    raise exception 'a key has another value here than in the copy: -v replace=1 overwrites it';
  end if;
end $$;
\endif

\set VERBOSITY sqlstate
do $$
declare
  saved record;
  known uuid;
begin
  for saved in select * from vault_in where name is not null loop
    select id into known from vault.secrets where name = saved.name;
    if known is null then
      perform vault.create_secret(
        new_secret := saved.secret,
        new_name := saved.name,
        new_description := coalesce(saved.description, ''));
    else
      perform vault.update_secret(
        secret_id := known,
        new_secret := saved.secret,
        new_description := saved.description);
    end if;
  end loop;
end $$;

\set VERBOSITY terse
do $$
begin
  if not exists (select from vault_in where name is not null) then
    raise exception 'there is no key in this copy';
  end if;
  if exists (
    select from vault_in saved
    left join vault.decrypted_secrets found on found.name = saved.name
    where saved.name is not null and found.decrypted_secret is distinct from saved.secret
  ) then
    raise exception 'a key does not read back as it was saved';
  end if;
end $$;

select count(name) || ' keys put back, ' || (count(*) - count(name))
  || ' without a name left out'
from vault_in;

commit;
