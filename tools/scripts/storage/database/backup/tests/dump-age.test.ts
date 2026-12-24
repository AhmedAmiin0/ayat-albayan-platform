// «Dump and encrypt» with the real age: what comes out opens with the owner's key, byte for byte.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { anAgeKey, NO_AGE, openWith } from '../testing/age.ts';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { DB_URL } from '../testing/secrets.ts';

const PLAIN = Buffer.concat([Buffer.from('PGDMP\0\x01rows'), Buffer.alloc(3_000_000)]);
const PG_DUMP = "printf 'PGDMP\\000\\001rows'; head -c 3000000 /dev/zero";

const dump = (recipients: Record<string, string>): ScriptRun =>
  runScript('dump.sh', {
    env: { DB_URL, PG_DUMP: 'pg_dump', ...recipients },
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
    const file = lockedFile(dump({ AGE_RECIPIENT: owner.recipient }));
    assert.ok(openWith(owner, file)?.equals(PLAIN));
    assert.equal(openWith(anAgeKey(), file), undefined);
  },
);

test(
  'with a test key beside it, each of the two keys opens the same file',
  { skip: NO_AGE },
  () => {
    const [owner, tester] = [anAgeKey(), anAgeKey()];
    const recipients = { AGE_RECIPIENT: owner.recipient, TEST_RECIPIENT: tester.recipient };
    const file = lockedFile(dump(recipients));
    for (const key of [owner, tester]) assert.ok(openWith(key, file)?.equals(PLAIN));
  },
);

test('a public key with a typing error is red and leaves no file', { skip: NO_AGE }, () => {
  const run = dump({ AGE_RECIPIENT: 'age1typo' });
  assert.equal(run.status, 1, run.log);
  assert.match(run.log, /^::error::pg_dump or age failed/);
  assert.deepEqual([run.files, run.outputs], [{}, {}]);
});
