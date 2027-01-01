-- The rows came in with the triggers off, so nobody checked a link. First `keys|<number>`, then for
-- each foreign key of public and auth `<schema.table.key>|<match type>|<rows without a partner>`.
-- A row with an empty column in its key points nowhere, which match type s (simple) allows.
select 'keys', count(*)
from pg_catalog.pg_constraint
where contype = 'f' and conparentid = 0
  and connamespace in ('public'::regnamespace, 'auth'::regnamespace);

select format(
  'select %L, %L, count(*) from %I.%I c where %s and not exists (select from %I.%I p where %s)',
  cn.nspname || '.' || ct.relname || '.' || c.conname, c.confmatchtype,
  cn.nspname, ct.relname, k.filled, pn.nspname, pt.relname, k.same)
from pg_catalog.pg_constraint c
join pg_catalog.pg_class ct on ct.oid = c.conrelid
join pg_catalog.pg_namespace cn on cn.oid = ct.relnamespace
join pg_catalog.pg_class pt on pt.oid = c.confrelid
join pg_catalog.pg_namespace pn on pn.oid = pt.relnamespace
cross join lateral (
  select string_agg(format('c.%I is not null', a.attname), ' and ' order by u.n) as filled,
    string_agg(format('p.%I = c.%I', b.attname, a.attname), ' and ' order by u.n) as same
  from unnest(c.conkey, c.confkey) with ordinality u(child, parent, n)
  join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = u.child
  join pg_catalog.pg_attribute b on b.attrelid = c.confrelid and b.attnum = u.parent
) k
where c.contype = 'f' and c.conparentid = 0 and cn.nspname in ('public', 'auth')
order by cn.nspname, ct.relname, c.conname
\gexec
