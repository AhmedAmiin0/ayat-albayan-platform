// The damages against the invented rows and the migrations: nobody can run this SQL here, so what
// a file can prove is proven here, and a renamed policy or trigger is found before CI finds it.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { differenceKindSchema } from '../../../compare/index.ts';
import type { DatabaseDamage } from '../damage.types.ts';
import { DAMAGES } from '../list.ts';

const MIGRATIONS = new URL(
  '../../../../../../../../packages/db/supabase/migrations/',
  import.meta.url,
);
const spaced = (text: string): string => text.replaceAll(/\s+/g, ' ');
const migrations = spaced(
  readdirSync(MIGRATIONS)
    .toSorted()
    .map((file) => readFileSync(new URL(file, MIGRATIONS), 'utf8'))
    .join('\n'),
);
const rowsFile = (name: string): string =>
  readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');
const invented = rowsFile('invented-rows.sql') + rowsFile('invented-import.sql');

const first = (pattern: RegExp, text: string): string => pattern.exec(text)?.[1] ?? '';

const inDatabase = DAMAGES.filter((one): one is DatabaseDamage => one.program === 'compare');
const named = (part: string): DatabaseDamage => {
  const [found, ...more] = inDatabase.filter(({ name }) => name.includes(part));
  assert.ok(found && more.length === 0, part);
  return found;
};

test('every damage has a name of its own', () => {
  const names = DAMAGES.map(({ name }) => name);
  assert.equal(new Set(names).size, names.length);
});

test('all three programs must turn red at least once', () => {
  assert.deepEqual([...new Set(DAMAGES.map(({ program }) => program))].toSorted(), [
    'compare',
    'needs',
    'open',
  ]);
});

test('every kind of difference that the comparison knows is damaged at least once', () => {
  const kinds = inDatabase.flatMap(({ report }) => Object.keys(report));
  assert.deepEqual([...new Set(kinds)].toSorted(), differenceKindSchema.options.toSorted());
});

test('no damage needs a superuser, and none leaves its own setting behind', () => {
  for (const { name, damage, undo } of inDatabase)
    assert.doesNotMatch(damage + undo, /supabase_admin|set role|session_replication_role/i, name);
});

test('what is dropped comes back in the very words of the migration that made it', () => {
  for (const part of ['policy', 'trigger', 'index', 'row security', 'file of a report'])
    assert.ok(migrations.includes(spaced(named(part).undo)), part);
});

test('the moment that load.sh brings from the copy is damaged, and only the database knows it', () => {
  const { damage, undo, report } = named('moment');
  assert.match(damage, /create or replace function public\.lesson_outcomes_since\(\)/);
  assert.deepEqual(report, { structure: 1 });
  assert.doesNotMatch(undo, /\d{4}-\d{2}/);
  const helpers = rowsFile('damage/keep.sql');
  for (const [, helper = ''] of (damage + undo).matchAll(/damage\.(\w+)\(/g))
    assert.ok(helpers.includes(`create function damage.${helper}(`), helper);
});

test('the undo names the same object as the damage', () => {
  for (const { name, damage, undo } of inDatabase) {
    const object = /(?:public|auth|wa_import|storage)\.(\w+)/.exec(damage)?.[1];
    assert.ok(object && undo.includes(object), name);
  }
});

test('a right to read is damaged for a role that is here, not for one made by hand', () => {
  // The source has invented-reader.sql with the same right: only the role makes the difference.
  assert.match(rowsFile('invented-reader.sql'), /grant select on all tables in schema public to/);
  const { damage, undo, report } = named('anybody may read');
  assert.equal(damage, 'grant select on public.wa_numbers to anon;');
  assert.equal(undo, 'revoke select on public.wa_numbers from anon;');
  assert.deepEqual(report, { rights: 1 });
  assert.ok(migrations.includes('revoke all on public.wa_numbers from anon;'));
  assert.doesNotMatch(migrations, /grant [^;]* on (?:table )?public\.wa_numbers to [^;]*anon/);
});

test('the rights that are touched are the ones the migrations set last', () => {
  const closed = 'public.integration_secret_set(text, text)';
  const hook = 'public.custom_access_token_hook';
  assert.ok(migrations.includes(`revoke execute on function ${closed} from public, anon,`));
  assert.ok(named('closed function').damage.includes(closed));
  assert.ok(migrations.includes(`grant execute on function ${hook} to supabase_auth_admin;`));
  const taken = spaced(named('sign-in hook').damage);
  assert.ok(taken.includes(`${hook}(jsonb) from supabase_auth_admin`));
});

test('every value a damage looks for stands in the invented rows', () => {
  const values = inDatabase.flatMap(({ damage }) => damage.match(/'[\w.-]*INVENTED\w*'/g) ?? []);
  assert.deepEqual(values, ["'wamid.INVENTED2'"]);
  for (const value of values) assert.ok(invented.includes(value), value);
  assert.ok(invented.includes("'code_seq'), 5000)"));
  assert.match(named('counter').undo, /5000/);
  assert.match(named('sign-in is away').damage, /restore-4@e2e\.local/);
});

test('the student whose row is taken shares the lesson: one equal column is no link', () => {
  const taken = first(/student_id = '([\w-]+)'/, named('student of a lesson').damage);
  const name = first(new RegExp(`set (\\w+) '${taken}'`), invented);
  const rows = first(/into public\.lesson_students [^;]*?values\s+([^;]+);/, invented);
  const pairs = [...rows.matchAll(/\(:'(\w+)', :'(\w+)'/g)].map(([, one, two]) => [one, two]);
  assert.deepEqual(pairs, [
    ['held', 'student_one'],
    ['held', name],
  ]);
  assert.match(invented, new RegExp(`into public\\.lesson_reports [^;]*\\(:'held', :'${name}'`));
});

test('open.sh knows every sentence that a thin copy must bring out', () => {
  const open = rowsFile('../open.sh');
  const says = DAMAGES.flatMap((one) => (one.program === 'open' ? [one.says] : []));
  assert.equal(says.length, 3);
  assert.deepEqual(
    says.filter((sentence) => !open.includes(sentence)),
    [],
  );
});
