// What load.sh meets outside: the rows as pg_restore writes them, and a database that remembers
// the text it was sent.
import { WHOLE } from './a-contents.ts';
import { aDataText } from './data-text.builder.ts';

const NAME = 'اسم مخترع';

export const ROWS_TEXT = aDataText()
  .table('public.students', 'id, full_name', [
    ['1', NAME],
    ['2', 'COPY public.fake (id) FROM stdin;'],
  ])
  .table('auth.users', 'id, email', [['7', 'person@example.com']])
  .counter('public.students_code_seq', 2)
  .build();
/** As pg_dump writes a function: always `CREATE FUNCTION`. */
export const FIXED_TEXT = aDataText()
  .raw(
    `CREATE FUNCTION public.lesson_outcomes_since() RETURNS timestamp with time zone
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$ select '2026-11-03 20:15:00+00'::timestamptz $$;
`,
  )
  .build();
export const EXTRA_TEXT = aDataText().raw('CREATE SCHEMA wa_import;\n').build();
export const EXTRA_RIGHTS = 'GRANT USAGE ON SCHEMA wa_import TO service_role;\n';

const EMPTY = {
  place: 'postgres.invented at host.invalid',
  logins: '0',
  extra: 'f',
  empty: 't',
  worker: 'f',
  younger: 'f',
};
/** What target.sql answers about the database that is to be filled; without more it is empty. */
export const aTarget = (more: Partial<typeof EMPTY> = {}): Record<string, string> => ({
  'target.txt': Object.entries({ ...EMPTY, ...more })
    .map(([what, answer]) => `${what}|${answer}\n`)
    .join(''),
});

export const PROGRAMS = {
  pg_restore: `case "$*" in
*rows.list*) cat "$TRIAL/rows.sql" ;;
*fixed.list*) cat "$TRIAL/fixed.sql" ;;
*extra.list*) cat "$TRIAL/extra.sql" ;;
*extra-rights.list*) cat "$TRIAL/extra-rights.sql" ;;
*) exit 9 ;;
esac`,
  psql: `case "$*" in
*/target.sql) cat "$TRIAL/target.txt" ;;
*"select rolname from pg_roles") printf 'anon\\nservice_role\\n' ;;
*--single-transaction*) for file; do :; done; cp "$file" "$TRIAL/sent"; echo 2 ;;
*) exit 9 ;;
esac`,
};

export const trial = (more: Record<string, string> = {}): Record<string, string> => ({
  'work/copy.dump': 'PGDMP',
  'work/contents.txt': WHOLE,
  'work/copied-at.txt': '2026-12-18T02:17:00Z\n',
  'migrations/1_first.sql': 'create table public.students (id bigint);\n-- on auth.users\n',
  'rows.sql': ROWS_TEXT,
  'fixed.sql': FIXED_TEXT,
  'extra.sql': EXTRA_TEXT,
  'extra-rights.sql': EXTRA_RIGHTS,
  ...aTarget(),
  ...more,
});
