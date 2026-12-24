// Step «Dump and encrypt» with a stand-in for pg_dump and age; dump-age.test.ts uses the real age.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { LOCK, opened } from '../testing/lock.ts';
import { aPublicKey } from '../testing/public-key.ts';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { assertNothingLeaked, DB_URL, OWNER_KEYS, TELLTALE } from '../testing/secrets.ts';

const NAME = /^ayat-db-\d{4}-\d{2}-\d{2}T\d{4}Z$/;
const ROWS = 'printf "PGDMP plain rows"';

function dump(programs: Record<string, string>, more: Record<string, string> = {}): ScriptRun {
  const env = { DB_URL, PG_DUMP: 'pg_dump', ...more };
  return runScript('dump.sh', { env, programs: { age: LOCK, ...programs } });
}

const on = (run: ScriptRun, program: string): string[] =>
  run.calls.filter((call) => call.startsWith(`${program} `));

test('one locked file named by its UTC minute, its checksum beside it, its name handed on', () => {
  const run = dump({ pg_dump: ROWS });
  assert.equal(run.status, 0, run.log);
  const name = run.outputs.name ?? '';
  assert.match(name, NAME);
  assert.ok(Math.abs(Date.parse(name.slice(8, 21) + ':' + name.slice(21)) - Date.now()) < 120_000);
  const [file, sum] = [`backup/${name}.dump.age`, `backup/${name}.dump.age.sha256`];
  assert.deepEqual(Object.keys(run.files), [file, sum]);
  assert.equal(opened(run.files[file]), 'PGDMP plain rows');
  const sha = createHash('sha256')
    .update(run.files[file] ?? '')
    .digest('hex');
  assert.equal(run.files[sum], `${sha}  ${name}.dump.age\n`);
  assert.match(run.log, /^backup: ayat-db-.*\.dump\.age, \d+ bytes encrypted, .*\n$/);
});

test('the log says how many keys of the owner open the copy, so one too many shows', () => {
  for (const [keys, count] of [
    [`# Owner\n${aPublicKey()}\n`, 1],
    [`# Owner\r\n${aPublicKey()}\r\n# A second\r\n${aPublicKey('p')}`, 2],
  ] as const) {
    const run = runScript('dump.sh', {
      env: { DB_URL, PG_DUMP: 'pg_dump', OWNER_KEYS: 'keys.txt' },
      programs: { age: LOCK, pg_dump: ROWS },
      files: { 'keys.txt': keys },
    });
    assert.match(run.log, new RegExp(` keys of owner-keys\\.txt that open it: ${count}\\n$`));
    assert.doesNotMatch(run.log, /age1/);
  }
});

test('the plain dump is never on the disk and never in the log', () => {
  const run = dump({ pg_dump: ROWS });
  assert.equal(Object.keys(run.files).length, 2);
  for (const content of [run.log, ...Object.values(run.files), ...Object.values(run.temp)])
    assert.doesNotMatch(content, /PGDMP|rows/);
  assert.deepEqual(run.open, []);
});

test('the four schemas with their rights, in the format pg_restore reads', () => {
  const [call = '', ...others] = on(dump({ pg_dump: ROWS }), 'pg_dump');
  assert.deepEqual(others, []);
  const args = call.split(' ').slice(1).sort();
  assert.deepEqual(args, [
    `--dbname=${DB_URL}`,
    '--format=custom',
    '--schema=auth',
    '--schema=public',
    '--schema=supabase_migrations',
    '--schema=wa_import',
  ]);
});

test('every moment is written in UTC, whatever zone the machine or the database has', () => {
  const run = dump({ pg_dump: 'printf "zone %s" "$PGTZ"' }, { PGTZ: 'Africa/Cairo' });
  assert.equal(opened(run.files[`backup/${run.outputs.name ?? ''}.dump.age`]), 'zone UTC');
});

test('locked for the keys of owner-keys.txt; for one more only when a test key is given', () => {
  assert.deepEqual(on(dump({ pg_dump: ROWS }), 'age'), [`age -R ${OWNER_KEYS}`]);
  assert.deepEqual(on(dump({ pg_dump: ROWS }, { TEST_RECIPIENT: '' }), 'age'), [
    `age -R ${OWNER_KEYS}`,
  ]);
  assert.deepEqual(on(dump({ pg_dump: ROWS }, { TEST_RECIPIENT: 'age1test' }), 'age'), [
    `age -R ${OWNER_KEYS} -r age1test`,
  ]);
});

test('a failing pg_dump or age is red, tells only how many lines it wrote, leaves no file', () => {
  const broken: Record<string, string>[] = [
    { pg_dump: `${ROWS}\n${TELLTALE}` },
    { pg_dump: ROWS, age: `cat > /dev/null\n${TELLTALE}` },
    { pg_dump: ROWS, age: TELLTALE },
  ];
  for (const programs of broken) {
    const run = dump(programs);
    assert.equal(run.status, 1, run.log);
    assert.match(
      run.log,
      /^::error::pg_dump or age failed \(6 error lines .*docs\/backups\.md\)\n$/,
    );
    assert.deepEqual(run.files, {});
    assert.deepEqual(run.outputs, {});
    assertNothingLeaked(run.log);
  }
});

test('an empty dump is red, not a green night, and leaves no file', () => {
  const run = dump({ pg_dump: 'exit 0' });
  assert.equal(run.status, 1, run.log);
  assert.match(run.log, /::error::pg_dump wrote nothing/);
  assert.deepEqual([run.files, run.outputs], [{}, {}]);
});

test('no checksum, no file: red with a line of its own', () => {
  const run = dump({ pg_dump: ROWS, sha256sum: TELLTALE });
  assert.equal(run.status, 1, run.log);
  assert.match(run.log, /^::error::the checksum of the dump could not be made .*backups\.md\)\n$/);
  assert.deepEqual([run.files, run.outputs], [{}, {}]);
  assertNothingLeaked(run.log);
});
