-- Empties every table of the schemas in :schemas (public,auth) in one command: tables that point to
-- each other can only go together. The caller has switched the triggers off before, or price_lists
-- refuses. The sign-in server's own list stays: it says how its tables look here.
select format('truncate table %s', string_agg(format('%I.%I', n.nspname, c.relname), ', '))
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p')
  and n.nspname = any (string_to_array(:'schemas', ','))
  and (n.nspname, c.relname) <> ('auth', 'schema_migrations')
\gexec
