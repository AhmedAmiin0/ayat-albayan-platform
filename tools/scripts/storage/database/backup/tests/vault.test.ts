// Step «Lock the vault's entries» with stand-ins for psql and age.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { test } from 'node:test';
import { NAME } from '../testing/a-copy.ts';
import { anAgeKey, NO_AGE, openWith } from '../testing/age.ts';
import { LOCK, opened } from '../testing/lock.ts';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { DB_URL, RECIPIENT, TELLTALE, VAULT_VALUE } from '../testing/secrets.ts';
import { assertNothingLeaked } from '../testing/secrets.ts';

const FILE = `vault/${NAME}.vault.age`;
const ENTRIES = `[{"id" : "1", "name" : "key:one", "secret" : "${VAULT_VALUE}"}]`;

/** psql: the first body answers the counting query, the second the query for the entries. */
const psql = (count: string, entries: string): string =>
  `case "$*" in *json*) ${entries} ;; *) ${count} ;; esac`;

const GOOD = psql("echo '1|1'", `echo '${ENTRIES}'`);

function lock(programs: Record<string, string>, more: Record<string, string> = {}): ScriptRun {
  const env = { DB_URL, AGE_RECIPIENT: RECIPIENT, PSQL: 'psql', NAME, ...more };
  return runScript('vault.sh', { env, programs: { age: LOCK, ...programs } });
}

function assertRed(run: ScriptRun, reason: RegExp): void {
  assert.equal(run.status, 1, run.log);
  assert.match(run.log, reason);
  assert.match(run.log, /^::error::.*docs\/backups\.md\)\n$/);
  assert.deepEqual(run.files, {});
  assertNothingLeaked(run.log);
}

test('the entries go locked into vault/, with a checksum; the log tells only how many', () => {
  const run = lock({ psql: GOOD });
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(Object.keys(run.files), [FILE, `${FILE}.sha256`]);
  assert.equal(opened(run.files[FILE]), `${ENTRIES}\n`);
  const sha = createHash('sha256')
    .update(run.files[FILE] ?? '')
    .digest('hex');
  assert.equal(run.files[`${FILE}.sha256`], `${sha}  ${NAME}.vault.age\n`);
  assert.equal(run.log, 'vault: entries locked: 1\n');
});

test('no plain entry on the disk, and nothing in backup/, which becomes a public file', () => {
  const run = lock({ psql: GOOD });
  assert.equal(Object.keys(run.files).length, 2);
  for (const content of [...Object.values(run.files), ...Object.values(run.temp)])
    assert.ok(!content.includes(VAULT_VALUE) && !content.includes('key:one'));
  assert.deepEqual(
    Object.keys(run.files).filter((path) => !path.startsWith('vault/')),
    [],
  );
  assert.deepEqual(run.open, []);
});

test('psql counts first, then reads all four columns; bare answers, stopping at an error', () => {
  const calls = lock({ psql: GOOD }).calls.filter((call) => call.startsWith('psql '));
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.match(call, /^psql -X -A -t -q -v ON_ERROR_STOP=1 /);
    assert.match(call, /from vault\.decrypted_secrets/);
  }
  assert.match(calls[0] ?? '', /count\(\*\), count\(decrypted_secret\)/);
  for (const column of ["'id', id", "'name', name", "'description', description"])
    assert.ok(calls[1]?.includes(column), column);
  assert.ok(calls[1]?.includes("'secret', decrypted_secret"));
});

test('the same locks as the dump: the owner, and a test key only when it is given', () => {
  const age = (more = {}): string[] =>
    lock({ psql: GOOD }, more).calls.filter((call) => call.startsWith('age '));
  assert.deepEqual(age(), [`age -r ${RECIPIENT}`]);
  assert.deepEqual(age({ TEST_RECIPIENT: 'age1test' }), [`age -r ${RECIPIENT} -r age1test`]);
});

test('an empty vault, or entries that cannot be opened: red with the numbers, nothing read', () => {
  for (const [answer, numbers] of [
    ['0|0', /\b0 entries/],
    ['20|18', /18 of 20 entries/],
  ] as const) {
    const run = lock({ psql: psql(`echo '${answer}'`, `echo '${ENTRIES}'`) });
    assertRed(run, numbers);
    assert.equal(run.calls.length, 1);
  }
});

test('an odd answer to the count is red and is not repeated', () => {
  for (const answer of ['', 'oops', '3', '3|x', VAULT_VALUE]) {
    const run = lock({ psql: psql(`echo '${answer}'`, `echo '${ENTRIES}'`) });
    assertRed(run, /could not count/);
    assert.ok(!run.log.includes('oops'));
  }
});

test('a failing psql or age is red, leaves no file, and its words stay out of the log', () => {
  const half = `printf '%s' '${ENTRIES.slice(0, 40)}'`;
  assertRed(lock({ psql: TELLTALE }), /could not count/);
  assertRed(lock({ psql: psql("echo '1|1'", `${half}\n${TELLTALE}`) }), /could not lock/);
  assertRed(lock({ psql: psql("echo '1|1'", 'exit 0') }), /could not lock/);
  assertRed(lock({ psql: GOOD, age: `cat > /dev/null\n${TELLTALE}` }), /could not lock/);
});

test('no checksum, no file: the stores send whatever lies in vault/, never half a pair', () => {
  assertRed(lock({ psql: GOOD, sha256sum: TELLTALE }), /could not make the checksum/);
});

test('a database that does not answer is given up after 20 seconds, not after minutes', () => {
  const run = lock({ psql: `echo "$PGCONNECT_TIMEOUT" >> "$RUNNER_TEMP/patience"\n${GOOD}` });
  assert.equal(run.temp.patience, '20\n20\n', run.log);
});

test('the real lock gives the same text back, letters of every script', { skip: NO_AGE }, () => {
  const owner = anAgeKey();
  const text = '[{"name" : "مفتاح", "secret" : "a\\"b\\\\c ü"}]';
  const programs = { psql: psql("echo '1|1'", `printf '%s\\n' '${text}'`) };
  const env = { DB_URL, AGE_RECIPIENT: owner.recipient, PSQL: 'psql', NAME };
  const run = runScript('vault.sh', { env, programs });
  assert.equal(run.status, 0, run.log);
  assert.equal(openWith(owner, join(run.folder, FILE))?.toString(), `${text}\n`);
});

test('psql is not installed: red with its own line, and no word of the shell', () => {
  const env = { DB_URL, AGE_RECIPIENT: RECIPIENT, NAME };
  assertRed(runScript('vault.sh', { env }), /could not count them/);
});

test('without the name of the dump it does not start', () => {
  const run = lock({ psql: GOOD }, { NAME: '' });
  assert.notEqual(run.status, 0);
  assert.deepEqual([run.calls, run.files], [[], {}]);
});
