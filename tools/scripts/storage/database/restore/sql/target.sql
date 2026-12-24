-- What stands in the database that is to be filled? `<what>|<answer>`, one a line: place, which
-- database this is · logins, their number · extra, is wa_import there · empty, no login, student
-- or message. Then two signs that somebody works with it now, which a database filled from this
-- copy never shows: worker, a lease that still runs · younger, rows made after :copied_at.
select 'place', :'USER' || ' at ' || :'HOST';
select 'logins', count(*) from auth.users;
select 'extra', to_regnamespace('wa_import') is not null;
select 'empty', not exists (select from auth.users)
  and not exists (select from public.students)
  and not exists (select from public.messages);

-- The holder that is left out is the lock of sending-off.sql. An older copy has no such table.
select to_regclass('public.worker_lease') is not null as leases \gset
\if :leases
select 'worker', exists (
  select from public.worker_lease
  where expires_at > clock_timestamp() and holder <> '00000000-0000-0000-0000-000000000000');
\else
select 'worker', false;
\endif

-- The name of a copy is cut to the minute, and its rows are read a little later.
select 'younger',
  exists (select from public.audit_log where at > :'copied_at'::timestamptz + interval '10 min')
  or exists (
    select from public.messages where created_at > :'copied_at'::timestamptz + interval '10 min');
