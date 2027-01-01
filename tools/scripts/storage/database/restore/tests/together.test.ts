// The scripts with the real programs of this folder behind them: only the database is a stand-in.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WHOLE } from '../testing/a-contents.ts';
import { aDataText } from '../testing/data-text.builder.ts';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { aTable, rightsOn, schemaText } from '../testing/schema-text/index.ts';
import { NEWER, OLDEST, PROGRAMS, trial } from '../testing/start-trial.ts';

const REAL_NODE = `exec '${process.execPath}' "$@"`;
const NAME = 'اسم مخترع';

const rows = (name: string): string =>
  aDataText()
    .table('public.students', 'id, full_name', [['1', name]])
    .counter('public.students_code_seq', 1)
    .build();
const TABLES = schemaText(aTable('students'), rightsOn('TABLE students', 'service_role'));
const ANSWERS = `case "$*" in *--data-only*) cat "$TRIAL/$SIDE-rows" ;;
*--schema-only*) cat "$TRIAL/$SIDE-tables" ;; esac`;

const compare = (target: string, copyTables = TABLES): RestoreRun =>
  runRestore('compare.sh', {
    files: {
      'work/contents.txt': WHOLE,
      'migrations/1_first.sql': 'create table public.students (id uuid);',
      'copy-rows': rows(NAME),
      'target-rows': target,
      'copy-tables': copyTables,
      'target-tables': TABLES,
    },
    programs: {
      node: REAL_NODE,
      pg_restore: `SIDE=copy\n${ANSWERS}`,
      pg_dump: `SIDE=target\n${ANSWERS}`,
      psql: `case "$*" in *links.sql) echo 'keys|1'; echo 'public.students.a_fkey|s|0' ;;
*pg_roles) printf 'anon\\nauthenticated\\nservice_role\\n' ;; *) echo 'bucket|reports|t' ;; esac`,
    },
  });

test('the same rows, tables and answers on both sides are green', () => {
  const run = compare(rows(NAME));
  assert.equal(run.status, 0, run.log);
  assert.doesNotMatch(run.log, /::error::/);
});

test('a reader made by hand in the source: green with one yellow line', () => {
  const made = 'GRANT SELECT ON TABLE public.students TO a_reader;\n';
  const own = rightsOn('TABLE students', 'service_role');
  const run = compare(rows(NAME), schemaText(aTable('students'), { ...own, sql: own.sql + made }));
  assert.equal(run.status, 0, run.log);
  assert.match(run.log, /^::warning::1 rights to read belong to 1 roles .*backups\.md\)$/m);
});

test('one other value is red with the name of its table, and is not told itself', () => {
  const run = compare(rows(`${NAME} آخر`));
  assert.equal(run.status, 1, run.log);
  assert.match(run.log, /public\.students/);
  assert.ok(!run.log.includes(NAME), run.log);
});

test('a target whose rows end in the middle is red', () => {
  assert.equal(compare(rows(NAME).split(String.raw`\.`)[0] ?? '').status, 1);
});

const start = (files: Record<string, string>): RestoreRun =>
  runRestore('start.sh', {
    files,
    env: { CI: 'true' },
    programs: { ...PROGRAMS, node: REAL_NODE },
  });

test('the real plan sets the files aside that the copy does not know', () => {
  const run = start(trial([]));
  assert.equal(run.status, 0, run.log);
  assert.equal(run.file(`work/aside/${NEWER}`), `-- ${NEWER}`);
  assert.equal(run.file('seen'), `${OLDEST}\n`);
});

test('a copy that knows more than this checkout stops before the database starts', () => {
  const applied = aDataText()
    .table('supabase_migrations.schema_migrations', 'version', [['20991231000000']])
    .build();
  const run = start(trial([], { 'applied.sql': applied }));
  assert.equal(run.status, 1);
  assert.match(run.log, /1 migrations that this checkout does not have/);
  assert.equal(run.file('pin'), undefined);
});
