// The steps of the check write invented rows, drop rules and open a closed right. A person has the
// address of a real database in the same variable: none of them may touch it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LOCAL_URL, runRestore } from '../run-restore.ts';
import { assertNothingTold } from '../telltale.ts';

const SCRIPT = readFileSync(new URL('../check.sh', import.meta.url), 'utf8');
const STEPS = [...SCRIPT.matchAll(/^ {2}([a-z]+)\) \w+ ;;$/gm)].map(([, name = '']) => name);
const ANY = { node: '', pnpm: '', psql: '', sudo: '' };

test('every step but the unit tests stops at an address that is not the local one', () => {
  assert.equal(STEPS.length, 10);
  const near = ['', `${LOCAL_URL}?host=db.example.com`, LOCAL_URL.replace('54322', '1')];
  // The first is the address of another machine that every trial gets without a word of its own.
  const envs: Record<string, string>[] = [{}, ...near.map((TARGET_URL) => ({ TARGET_URL }))];
  for (const name of STEPS.filter((step) => step !== 'tests'))
    for (const env of envs) {
      const run = runRestore('testing/check.sh', { args: [name], env, programs: ANY });
      assert.equal(run.status, 1, name);
      assert.match(run.log, /^::error::.*only.*local/);
      assert.deepEqual(run.calls, []);
      assertNothingTold(run);
    }
});

test('the local address is the one of the restore scripts', () => {
  for (const file of ['../../common.sh', '../check.sh', '../damage/environment.schemas.ts']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.deepEqual(text.match(/postgresql:\/\/[^'\s]+/g), [LOCAL_URL], file);
  }
});
