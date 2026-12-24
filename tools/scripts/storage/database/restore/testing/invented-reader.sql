-- A role made by hand that may read every table, as the live database has one. The copy holds its
-- rights but never the role itself: the load must not stop at them, and the comparison counts them
-- in one yellow line. Run by `postgres`, last, so that it can read the invented tables too.
begin;

create role invented_reader nologin;
grant usage on schema public, wa_import to invented_reader;
grant select on all tables in schema public to invented_reader;
grant select on wa_import.dict to invented_reader;
alter default privileges in schema public grant select on tables to invented_reader;

commit;
