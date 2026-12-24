// «Dump and encrypt» with the real age: what comes out opens with the owner's key, byte for byte.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { anAgeKey, anOwnerFile, NO_AGE, openWith } from '../testing/age.ts';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { DB_URL } from '../testing/secrets.ts';

const PLAIN = Buffer.concat([Buffer.from('PGDMP\0\x01rows'), Buffer.alloc(3_000_000)]);
const PG_DUMP = "printf 'PGDMP\\000\\001rows'; head -c 3000000 /dev/zero";

const dump = (OWNER_KEYS: string, more: Record<string, string> = {}): ScriptRun =>
  runScript('dump.sh', {
    env: { DB_URL, PG_DUMP: 'pg_dump', OWNER_KEYS, ...more },
    programs: { pg_dump: PG_DUMP },
  });

function lockedFile(run: ScriptRun): string {
  assert.equal(run.status, 0, run.log);
  return join(run.folder, 'backup', `${run.outputs.name ?? ''}.dump.age`);
}

test(
  'the key opens the file and finds the whole dump; another key does not',
  { skip: NO_AGE },
  () => {
    const owner = anAgeKey();
    const file = lockedFile(dump(anOwnerFile(owner.recipient)));
    assert.ok(openWith(owner, file)?.equals(PLAIN));
    assert.equal(openWith(anAgeKey(), file), undefined);
  },
);

test('two keys in the file and one of the test: each of them alone opens', { skip: NO_AGE }, () => {
  const [owner, second, tester] = [anAgeKey(), anAgeKey(), anAgeKey()];
  const keys = anOwnerFile(owner.recipient, second.recipient);
  const file = lockedFile(dump(keys, { TEST_RECIPIENT: tester.recipient }));
  for (const key of [owner, second, tester]) assert.ok(openWith(key, file)?.equals(PLAIN));
});

test('a key with a typing error, or no key at all, is red, no file', { skip: NO_AGE }, () => {
  const { recipient } = anAgeKey();
  const typo = recipient.replace(/.$/, (sign) => (sign === 'q' ? 'p' : 'q'));
  // Never a copy that only the test could open: its key dies with the run.
  for (const [keys, more] of [
    [anOwnerFile(typo), {}],
    [anOwnerFile(), {}],
    [anOwnerFile(), { TEST_RECIPIENT: recipient }],
    ['/nowhere/owner-keys.txt', { TEST_RECIPIENT: recipient }],
  ] as const) {
    const run = dump(keys, more);
    assert.equal(run.status, 1, run.log);
    assert.match(run.log, /^::error::pg_dump or age failed/);
    assert.deepEqual([run.files, run.outputs], [{}, {}]);
  }
});
