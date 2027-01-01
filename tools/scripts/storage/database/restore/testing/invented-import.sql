-- A stand-in for `wa_import`, the schema that lives only in the live database: no migration makes
-- it. One table, one function, one right of each kind. Run by `postgres`.
begin;

create schema wa_import;
-- No key on purpose: the only place where a whole row can stand twice.
create table wa_import.dict (word text not null, meaning text);
insert into wa_import.dict (word, meaning) values
  ('one', 'واحد'), ('two', E'line one\nline two'), ('three', null);

create function wa_import.wamid(sent boolean) returns text
  language sql immutable set search_path = ''
  as $$ select case when sent then 'out' else 'in' end $$;

revoke execute on function wa_import.wamid(boolean) from public;
grant usage on schema wa_import to service_role;
grant select on wa_import.dict to service_role;
grant execute on function wa_import.wamid(boolean) to service_role;

commit;
