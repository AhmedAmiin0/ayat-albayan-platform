// The committed file with the public keys that lock every nightly copy. This test waits for a
// person: until his key is in the file there is nothing to lock a copy with, and nobody may merge.
// It stands alone here: db-restore-check runs every file that needs the real age, and that check
// has to go through before the key comes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runScript } from '../testing/run-script.ts';

const WAITS =
  'owner-keys.txt has no public key yet. The owner makes the pair and gives the public half' +
  ' (docs/backups.md, «Switch it on», step 1): one line in that file. Red until then.';

test("WAITS FOR THE OWNER'S KEY: owner-keys.txt holds public keys and comments, nothing else", () => {
  // Without OWNER_KEYS: the judge of the night, on the file of the night.
  const run = runScript('switch.sh', { env: { HAS_DB_URL: 'true' } });
  assert.equal(run.status, 0, run.log);
  assert.equal(run.outputs.on, 'true', WAITS);
});
