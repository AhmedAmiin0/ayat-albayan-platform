-- A new project at Supabase, before the migrations (docs/backups.md, step 5). New tables, counters
-- and functions of `postgres` are open to the three roles of the API, as in the project the copy
-- came from: our migrations count on that, and each table has its own rules. Supabase asks for it
-- on the page of the new project; this file makes it so whatever was chosen there. Run by
-- `postgres`; a second time changes nothing.
alter default privileges for role postgres in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on functions to anon, authenticated, service_role;
