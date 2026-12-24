-- What the damages need to take one row out of a table and to bring it back exactly as it was,
-- its times included, and the same for the text of a function that no file holds. A schema of its
-- own: the comparison never looks at it. Run by `postgres`.
create schema damage;

create function damage.take(place regclass, which text) returns void
  language plpgsql set search_path = '' as $$
declare taken bigint;
begin
  execute format('create table damage.kept as select * from %s where %s', place, which);
  execute format('delete from %s where %s', place, which);
  get diagnostics taken = row_count;
  if taken <> 1 then
    raise exception 'damage.take: % rows, not one', taken;
  end if;
end $$;

create function damage.put_back(place regclass) returns void
  language plpgsql set search_path = '' as $$
declare columns text;
begin
  -- A generated column refuses a value: the database computes it again.
  select string_agg(quote_ident(a.attname), ', ' order by a.attnum) into columns
  from pg_catalog.pg_attribute a
  where a.attrelid = place and a.attnum > 0 and not a.attisdropped and a.attgenerated = '';
  execute format('insert into %1$s (%2$s) select %2$s from damage.kept', place, columns);
  drop table damage.kept;
end $$;

create function damage.keep_function(which regprocedure) returns void
  language plpgsql set search_path = '' as $$
begin
  execute format('create table damage.kept_function as select %L::text as words',
    pg_catalog.pg_get_functiondef(which));
end $$;

create function damage.function_back(which regprocedure) returns void
  language plpgsql set search_path = '' as $$
declare kept text;
begin
  select words into strict kept from damage.kept_function;
  execute kept;
  if pg_catalog.pg_get_functiondef(which) <> kept then
    raise exception 'damage.function_back: % is not as it was', which;
  end if;
  drop table damage.kept_function;
end $$;
