import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { aDataText } from '../../testing/data-text.builder.ts';
import type { Row } from '../../testing/data-text.types.ts';
import { folderOf, start, type Started } from '../../testing/program/index.ts';

const FILES = ['20261201000100_one.sql', '20261202000100_two.sql', '20261203000100_three.sql'];
const [ONE = '', TWO = '', THREE = ''] = FILES.map((file) => file.slice(0, 14));

// The statements of a migration are kept beside its version, with their tabs and line ends.
const known = (...versions: string[]): Row[] =>
  versions.map((version) => [`{"create table secret (\n\tid uuid\n)"}`, version, 'a_name']);

const listed = (rows: Row[], columns = 'statements, version, name'): string =>
  aDataText().table('supabase_migrations.schema_migrations', columns, rows).build();

function plan(applied: string, files = FILES): { folder: string; run: Started } {
  const folder = folderOf({ 'applied.txt': applied, 'files.txt': `${files.join('\n')}\n` });
  return { folder, run: start('plan/cli.ts', { args: [folder] }) };
}

const asideOf = (folder: string): string => readFileSync(join(folder, 'aside.txt'), 'utf8');

test('the files to set aside, one a line, and one line of totals', () => {
  const { folder, run } = plan(listed(known(TWO)));
  assert.deepEqual(
    [run.status, run.log],
    [
      0,
      'migrations: 3 files, 1 in the copy, 2 set aside,' +
        ' 1 of them older than the newest in the copy\n',
    ],
  );
  assert.equal(asideOf(folder), [FILES[0], FILES[2], ''].join('\n'));
});

test('nothing to set aside is an empty file, not a missing one', () => {
  const { folder, run } = plan(listed(known(ONE, TWO, THREE)));
  assert.deepEqual([run.status, asideOf(folder)], [0, '']);
  assert.match(run.log, /^migrations: 3 files, 3 in the copy, 0 set aside, /);
});

test('red with one sentence, and no list for the next step', () => {
  const none = '::error::this copy has no list of migrations';
  const odd = '::error::the list of migrations in this copy cannot be read';
  const cut = listed(known(ONE)).split('\n\\.')[0] ?? '';
  const rows: [string, string][] = [
    ['', none],
    [listed([]), none],
    [
      aDataText()
        .table('public.schema_migrations', 'version', [[ONE]])
        .build(),
      none,
    ],
    [cut, '::error::the text ends in the middle of a table'],
    [listed(known('secret')), odd],
    [listed([[ONE]], 'number'), odd],
    [
      listed(known(ONE, '20261130000100', '20261209000100')),
      '::error::the copy knows 2 migrations that this checkout does not have',
    ],
  ];
  for (const [applied, sentence] of rows) {
    const { folder, run } = plan(applied);
    assert.equal(run.status, 1, sentence);
    assert.equal(run.lines.length, 1, sentence);
    assert.ok(run.log.startsWith(sentence), run.log);
    assert.doesNotMatch(run.log, /secret|2026/);
    assert.equal(existsSync(join(folder, 'aside.txt')), false);
  }
});

test('a missing file is red', () => {
  const halves: Record<string, string>[] = [
    { 'files.txt': '' },
    { 'applied.txt': listed(known(ONE)) },
  ];
  for (const files of halves)
    assert.equal(start('plan/cli.ts', { args: [folderOf(files)] }).status, 1);
});
