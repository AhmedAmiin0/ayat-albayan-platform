// compare.sh: the same questions to the copy and to the database that was filled from it.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { PROGRAMS, trial } from '../testing/compare-trial.ts';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const compare = (files = trial(), programs = {}): RestoreRun =>
  runRestore('compare.sh', {
    files,
    env: { REPORT: '/tmp/report' },
    programs: { ...PROGRAMS, ...programs },
  });
const call = (run: RestoreRun, ...words: string[]): string =>
  run.calls.find((one) => words.every((word) => one.includes(word))) ?? '';
const entriesOf = (run: RestoreRun, name: string): string[] =>
  (run.file(`work/compare/${name}.list`) ?? '').split('\n').filter(Boolean);

test('the program that compares finds all seven answers in one folder', () => {
  const run = compare();
  assert.equal(run.status, 0, run.log);
  const answers = {
    'copy-rows.json': 'rows of the copy\n',
    'target-rows.json': 'rows of the target\n',
    'copy-schema.sql': 'tables of the copy\n',
    'target-schema.sql': 'tables of the target\n',
    'links.txt': 'keys|1\npublic.a.b|s|0\n',
    'outside.txt': 'bucket|reports|t\n',
    'roles.txt': 'anon\n',
  };
  for (const [name, text] of Object.entries(answers))
    assert.equal(run.file(`work/compare/${name}`), text, name);
  assert.ok(call(run, 'compare/cli.ts').endsWith(` ${join(run.folder, 'work/compare')}`));
  assert.equal(run.file('told'), `/tmp/report ${join(run.folder, 'migrations')}\n`);
});

test('both sides leave the same lists out and are asked in the same words', () => {
  const run = compare();
  const rows = entriesOf(run, 'rows').join('\n');
  assert.match(rows, / TABLE DATA public students .*\n.* TABLE DATA wa_import dict /s);
  assert.doesNotMatch(rows, /schema_migrations/);
  const schemas = '--schema=public --schema=auth --schema=wa_import';
  const dumped = call(run, 'pg_dump', '--data-only');
  assert.match(dumped, new RegExp(`${schemas} --exclude-table=auth\\.schema_migrations --dbname=`));
  const tables = entriesOf(run, 'schema').join('\n');
  assert.match(tables, / TABLE auth users /);
  assert.match(tables, / ACL - SCHEMA wa_import /);
  assert.doesNotMatch(tables, / supabase_migrations /);
  assert.match(call(run, 'pg_dump', '--schema-only'), new RegExp(`${schemas} `));
  for (const program of ['pg_dump', 'pg_restore'])
    assert.match(call(run, `${program} `, '--schema-only'), / --restrict-key=n2 /);
  assert.equal(run.file('zone'), 'UTC\n');
});

test('its words and its verdict are those of the program', () => {
  const run = compare(trial({ verdict: '1' }));
  assert.equal(run.status, 1);
  assert.equal(run.log, '::notice::12 tables, 0 differences\n');
  assert.equal(compare().status, 0);
});

test('a program that fails, also inside a pipe, is red before anything is compared', () => {
  const half = `echo half; ${TELLTALE.replaceAll('\n', '; ')}`;
  const fails = (name: keyof typeof PROGRAMS, word: string): Record<string, string> => ({
    [name]: `case "$*" in *${word}*) ${half} ;; esac\n${PROGRAMS[name]}`,
  });
  const rows: [Record<string, string>, RegExp][] = [
    [fails('pg_restore', '--data-only'), /rows of the copy.*3 error lines/],
    [fails('pg_restore', '--schema-only'), /tables of the copy/],
    [fails('pg_dump', '--data-only'), /rows of the restored database/],
    [fails('pg_dump', '--schema-only'), /tables of the restored database/],
    [fails('psql', 'links.sql'), /links/],
    [fails('psql', 'outside.sql'), /outside/],
    [fails('psql', 'pg_roles'), /roles/],
  ];
  for (const [programs, sentence] of rows) {
    const run = compare(trial(), programs);
    assertRed(run, sentence);
    assert.equal(call(run, 'compare/cli.ts'), '');
  }
});

test('rows that cannot be counted are red', () => {
  const run = compare(trial(), { node: 'cat > /dev/null; echo "::error::odd line 7"; exit 1' });
  assertRed(run, /rows of the copy/);
  assert.match(run.log, /odd line 7/);
});

test('a warning of a program that ended well is not told as an error of the comparison', () => {
  const warns = { pg_dump: `echo 'pg_dump: warning: circular keys' >&2\n${PROGRAMS.pg_dump}` };
  const red = compare(trial({ verdict: '1' }), warns);
  assert.equal(red.log, '::notice::12 tables, 0 differences\n');
  const crash = `case "$*" in *compare/cli.ts*) echo hidden >&2; exit 7 ;; esac\n${PROGRAMS.node}`;
  const run = compare(trial(), { ...warns, node: crash });
  assert.equal(run.status, 1);
  assert.equal(run.log, 'compare/cli.ts: 1 error lines kept out of the log\n');
  assert.match(run.file('work/errors.txt') ?? '', /circular keys[^]*hidden/);
});
