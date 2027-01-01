// Two tables are left out of the comparison, by name. One name more in that list would be a table
// that nobody looks at: the restore stays green while its rows are gone.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { RowsDigest } from '../../dump-text/index.ts';
import { compareRows } from '../rows.ts';

const MIGRATIONS = new URL(
  '../../../../../../../packages/db/supabase/migrations/',
  import.meta.url,
);
const CREATES = /^create table (?:if not exists )?(public\.\w+)/gim;
const ours = readdirSync(MIGRATIONS)
  .filter((name) => name.endsWith('.sql'))
  .flatMap((name) => [...readFileSync(new URL(name, MIGRATIONS), 'utf8').matchAll(CREATES)])
  .map(([, table = '']) => table);
const others = 'users identities sessions refresh_tokens mfa_factors one_time_tokens'
  .split(' ')
  .map((name) => `auth.${name}`)
  .concat('wa_import.dict');
const LEFT_OUT = ['auth.schema_migrations', 'supabase_migrations.schema_migrations'];

const withRows = (names: readonly string[], rows: number): RowsDigest =>
  Object.fromEntries(names.map((name) => [name, { rows, print: String(rows), columns: 'id' }]));

test('one row fewer is told of every table, but of the two lists of migrations', () => {
  assert.ok(ours.length > 100, 'the tables of the migrations are not found');
  const all = [...new Set([...ours, ...others, ...LEFT_OUT])];
  const differences = compareRows({ copy: withRows(all, 5), target: withRows(all, 4) });
  const told = new Set(differences.map(({ subject }) => subject.shown.replace('table ', '')));
  assert.deepEqual(
    all.filter((name) => !told.has(name)),
    LEFT_OUT,
  );
});
