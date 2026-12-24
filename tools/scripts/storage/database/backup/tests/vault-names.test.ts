// Step «List the names of the saved keys»: names only, and only for the key of the restore test.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { NAME } from '../testing/a-copy.ts';
import { anAgeKey, anOwnerFile, NO_AGE, openWith } from '../testing/age.ts';
import { LOCK, opened } from '../testing/lock.ts';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { assertNothingLeaked, DB_URL, OWNER_KEYS, TELLTALE } from '../testing/secrets.ts';

const TESTER = 'age1test';
const FILE = `names/${NAME}.names.age`;
const NAMES = 'google:refresh_token\nintegration:WA_VERIFY_TOKEN\n';
const GOOD = `printf '${NAMES.replaceAll('\n', String.raw`\n`)}'`;

function list(programs: Record<string, string>, more: Record<string, string> = {}): ScriptRun {
  // The owner's key is here only to prove that the script does not take it.
  const env = { DB_URL, OWNER_KEYS, TEST_RECIPIENT: TESTER, PSQL: 'psql', NAME };
  return runScript('vault-names.sh', {
    env: { ...env, ...more },
    programs: { age: LOCK, ...programs },
  });
}

/** A yellow line: the night is good, only its test gets no names. */
function assertNone(run: ScriptRun, reason: RegExp): void {
  assert.equal(run.status, 1, run.log);
  assert.match(run.log, /^::warning::[^\n]*\(docs\/backups\.md\)\n$/);
  assert.match(run.log, reason);
  assert.deepEqual(run.files, {});
  assertNothingLeaked(run.log);
}

test('one locked file with a name on each line, for the test alone and not for the owner', () => {
  const run = list({ psql: GOOD });
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(Object.keys(run.files), [FILE]);
  assert.equal(opened(run.files[FILE]), NAMES);
  assert.deepEqual(
    run.calls.filter((call) => call.startsWith('age ')),
    [`age -r ${TESTER}`],
  );
});

test('the names and nothing else is asked, of the table that holds no open value', () => {
  const calls = list({ psql: GOOD }).calls.filter((call) => call.startsWith('psql '));
  assert.deepEqual(calls, [
    `psql -X -A -t -q -v ON_ERROR_STOP=1 --dbname=${DB_URL}` +
      ' -c select name from vault.secrets where name is not null order by name',
  ]);
});

test('no name is in the log or open on the disk', () => {
  const run = list({ psql: GOOD });
  for (const text of [run.log, ...Object.values(run.files), ...Object.values(run.temp)])
    assert.doesNotMatch(text, /refresh_token|WA_VERIFY/);
  assert.deepEqual(run.open, []);
});

test('no name at all is no list: the vault cannot be empty', () => {
  assertNone(list({ psql: 'exit 0' }), /restore test/);
});

test('a program that fails is one yellow line, tells only how much it said, leaves no file', () => {
  assertNone(list({ psql: `${GOOD}\n${TELLTALE}` }), /6 error lines/);
  assertNone(list({ psql: GOOD, age: `cat > /dev/null\n${TELLTALE}` }), /6 error lines/);
  assertNone(list({ psql: 'exit 127' }), /restore test/);
});

test('without the lock of the test, or the name of the copy, it does not start', () => {
  for (const name of ['TEST_RECIPIENT', 'NAME']) {
    const run = list({ psql: GOOD }, { [name]: '' });
    assert.notEqual(run.status, 0);
    assert.deepEqual([run.calls, run.files], [[], {}], name);
  }
});

test('a database that does not answer is given up after 20 seconds', () => {
  const run = list({ psql: `echo "$PGCONNECT_TIMEOUT" >> "$RUNNER_TEMP/patience"\n${GOOD}` });
  assert.equal(run.temp.patience, '20\n');
});

test('the real lock opens for the test and for no other key', { skip: NO_AGE }, () => {
  const [owner, tester] = [anAgeKey(), anAgeKey()];
  const env = {
    ...{ DB_URL, PSQL: 'psql', NAME },
    OWNER_KEYS: anOwnerFile(owner.recipient),
    TEST_RECIPIENT: tester.recipient,
  };
  const run = runScript('vault-names.sh', { env, programs: { psql: GOOD } });
  assert.equal(run.status, 0, run.log);
  const file = join(run.folder, FILE);
  assert.equal(openWith(tester, file)?.toString(), NAMES);
  assert.equal(openWith(owner, file), undefined);
});
