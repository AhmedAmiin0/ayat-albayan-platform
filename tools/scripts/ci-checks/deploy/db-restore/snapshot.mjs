// What a restored database must have in common with the one it was copied from, as sorted lines per
// section. Read with catalogue queries of its own, so it does not lean on the pg_dump comparison
// that docs/backups.md does. Every query returns one text column, `line`.
import postgres from 'postgres';

const COPIED_TABLES = `select format('%I.%I', schemaname, tablename) as name from pg_tables
  where schemaname in ('public', 'auth') and (schemaname, tablename) <> ('auth', 'schema_migrations')`;

const SECTIONS = {
  // supabase_auth_admin runs the login hook that puts the role into each token.
  'function rights': `select format('%s: %s', p.oid::regprocedure, r.name) as line
    from pg_proc p cross join unnest(array['anon', 'authenticated', 'service_role',
      'supabase_auth_admin']) as r(name)
    where p.pronamespace = 'public'::regnamespace and has_function_privilege(r.name, p.oid, 'execute')`,
  'table rights': `select format('%s: %s %s', o.name, coalesce(g.rolname, 'public'),
      string_agg(a.privilege_type, ',' order by a.privilege_type)) as line
    from (
      select c.oid::regclass::text, coalesce(c.relacl,
        acldefault(case c.relkind when 'S' then 's' else 'r' end::"char", c.relowner))
      from pg_class c
      where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'S')
      union all
      select format('%s.%I', t.attrelid::regclass, t.attname), t.attacl
      from pg_attribute t join pg_class c on c.oid = t.attrelid
      where c.relnamespace = 'public'::regnamespace and t.attacl is not null
    ) as o(name, acl)
    cross join lateral aclexplode(o.acl) a left join pg_roles g on g.oid = a.grantee
    group by o.name, g.rolname`,
  'default rights': `select format('%s: %s %s', d.defaclobjtype, g.rolname,
      string_agg(a.privilege_type, ',' order by a.privilege_type)) as line
    from pg_default_acl d cross join lateral aclexplode(d.defaclacl) a
    join pg_roles g on g.oid = a.grantee
    where d.defaclnamespace = 'public'::regnamespace and d.defaclrole = 'postgres'::regrole
    group by d.defaclobjtype, g.rolname`,
  'row level security': `select format('%s: on=%s forced=%s', oid::regclass, relrowsecurity,
      relforcerowsecurity) as line
    from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')`,
  policies: `select format('%s.%s %s: %s %s to %s using (%s) check (%s)', schemaname, tablename,
      policyname, permissive, cmd, roles, qual, with_check) as line
    from pg_policies where schemaname in ('public', 'storage')`,
  constraints: `select format('%s %s: %s', conrelid::regclass, conname,
      pg_get_constraintdef(oid)) as line
    from pg_constraint where connamespace = 'public'::regnamespace and conrelid <> 0`,
  'realtime tables': `select format('%s.%s', schemaname, tablename) as line
    from pg_publication_tables where pubname = 'supabase_realtime'`,
  'storage buckets': `select format('%s: public=%s limit=%s types=%s', id, public, file_size_limit,
      allowed_mime_types) as line from storage.buckets`,
  'applied migrations': `select format('%s %s', version, name) as line
    from supabase_migrations.schema_migrations`,
  // The checksum also catches a row that a trigger changed while it was loaded.
  rows: `select format('%s: %s', t.name, (xpath('/row/line/text()', query_to_xml(format(
      'select count(*) || '' rows '' || coalesce(md5(string_agg(r::text, '','' order by r::text)),
        ''-'') as line from %s r', t.name), false, true, '')))[1]) as line
    from (${COPIED_TABLES}) t`,
};

const MISSING_TABLE = '42P01';

const linesOf = (sql, query) =>
  sql.unsafe(query).then(
    (rows) => rows.map((row) => row.line),
    (error) => (error.code === MISSING_TABLE ? [] : Promise.reject(error)),
  );

/** { section: [line, …] } of the database at `url`. */
export async function snapshot(url) {
  const sql = postgres(url, { max: 1 });
  try {
    const names = Object.keys(SECTIONS);
    const lines = await Promise.all(names.map((name) => linesOf(sql, SECTIONS[name])));
    return Object.fromEntries(names.map((name, i) => [name, lines[i]]));
  } finally {
    await sql.end();
  }
}
