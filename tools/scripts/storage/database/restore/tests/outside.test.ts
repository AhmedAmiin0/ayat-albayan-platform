// outside.sql: what the migrations put where a copy never reaches. A new one that is missing in
// the list would be missing after a real restore too, and nobody would know.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const MIGRATIONS = new URL('../../../../../../packages/db/supabase/migrations/', import.meta.url);
const SQL = readFileSync(new URL('../sql/outside.sql', import.meta.url), 'utf8');
const COMMON = readFileSync(new URL('../common.sh', import.meta.url), 'utf8');

const migrations = readdirSync(MIGRATIONS)
  .filter((name) => name.endsWith('.sql'))
  .toSorted()
  .map((name) => ({
    version: name.split('_')[0] ?? '',
    sql: readFileSync(new URL(name, MIGRATIONS), 'utf8').replaceAll(/--.*$/gm, ''),
  }));

const BUCKETS = /insert into storage\.buckets\b[^;]*;/gi;
const MAKES: Record<string, (sql: string) => string[]> = {
  publication: (sql) => all(sql, /alter publication supabase_realtime add table ([\w.]+)/gi),
  policy: (sql) => all(sql, /create policy "?(\w+)"? on realtime\.messages/gi),
  extension: (sql) => all(sql, /create extension (?:if not exists )?"?([\w-]+)/gi),
  bucket: (sql) => (sql.match(BUCKETS) ?? []).flatMap((one) => all(one, /\('([\w-]+)', '\1',/g)),
};

function all(text: string, pattern: RegExp): string[] {
  return [...text.matchAll(pattern)].map(([, name = '']) => name);
}

// A later migration takes a rule on the stored files away or makes it anew: the last word counts.
const FILE_RULES = /\b(create|drop) policy (?:if exists )?"?(\w+)"? on storage\.objects/gi;
const lastWords = new Map(
  migrations.flatMap(({ version, sql }) =>
    [...sql.matchAll(FILE_RULES)].map(([, verb = '', name = '']) => [name, { verb, version }]),
  ),
);
const fileRules = [...lastWords].flatMap(([name, { verb, version }]) =>
  verb.toLowerCase() === 'create' ? [`file_rule ${name} ${version}`] : [],
);

const made = migrations
  .flatMap(({ version, sql }) =>
    Object.entries(MAKES).flatMap(([kind, names]) =>
      names(sql).map((name) => `${kind} ${name} ${version}`),
    ),
  )
  .concat(fileRules);
const LISTED = /\('(\w+)', '([\w.-]+)', '(\d{14})'\)/g;
const listed = [...SQL.matchAll(LISTED)].map(([, ...parts]) => parts.join(' '));

test('all that the migrations put outside the copied schemas is asked for, nothing else', () => {
  assert.deepEqual(listed.toSorted(), made.toSorted());
});

test('the reading of the migrations finds each kind, so an empty list cannot pass', () => {
  for (const kind of [...Object.keys(MAKES), 'file_rule'])
    assert.ok(
      made.some((one) => one.startsWith(`${kind} `)),
      kind,
    );
});

test('what a migration that was set aside would have made is not asked for', () => {
  assert.match(SQL, /since in \(select version from supabase_migrations\.schema_migrations\)/);
});

// A table in a schema that is not copied would stand empty after a restore, on both sides of the
// comparison: nothing else would ask for it.
const COPIED = ['public', 'auth', 'wa_import'];
const PLACES = [
  /\bcreate schema (?:if not exists )?"?(\w+)/gi,
  /\bcreate (?:unlogged |foreign )?table (?:if not exists )?"?(\w+)"?\./gi,
  /\bcreate materialized view (?:if not exists )?"?(\w+)"?\./gi,
  /\bset schema "?(\w+)/gi,
];

test('no migration puts a table into a schema that the copy does not hold', () => {
  const [, schemas = ''] = /^SCHEMAS=(.+)$/m.exec(COMMON) ?? [];
  assert.deepEqual([...schemas.split(','), 'wa_import'], COPIED);
  const places = migrations.flatMap(({ sql }) => PLACES.flatMap((place) => all(sql, place)));
  assert.ok(places.length > 100, 'the tables of the migrations are not found');
  assert.deepEqual(
    [...new Set(places)].filter((name) => !COPIED.includes(name)),
    [],
  );
});
