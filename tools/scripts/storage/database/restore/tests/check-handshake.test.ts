// db-restore-check.yml proves on every pull request that the two jobs of a real night find each
// other: one makes the key and hands out its public half, the other waits for it with the night's
// script.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { check, text, WORKFLOWS } from '../testing/workflow/check.ts';

const { lock, restore } = check.jobs;

test('the second job is the dump of a night: it gets the lock while the first still works', () => {
  const { steps: own, ...frame } = lock;
  assert.deepEqual(frame, {
    ...{ 'runs-on': 'ubuntu-24.04', 'timeout-minutes': 12 },
    env: { RESTORE: 'tools/scripts/storage/database/restore' },
    permissions: { contents: 'read', actions: 'read' },
  });
  assert.deepEqual(own.map(({ id, run, env }) => ({ id, run, env })).slice(1), [
    { id: undefined, run: 'bash "$RESTORE/../tools.sh"', env: {} },
    {
      id: 'lock',
      run: 'bash "$RESTORE/../backup/test-lock.sh"',
      env: { GH_TOKEN: '${{ github.token }}', LIMIT: '420' },
    },
    // test-lock.sh is green without a lock: only this step makes that red.
    {
      id: undefined,
      run: '[[ "$RECIPIENT" == age1pq1* ]]',
      env: { RECIPIENT: '${{ steps.lock.outputs.recipient }}' },
    },
  ]);
  assert.ok(own.every((step) => step.if === undefined));
});

test('the public half of the key leaves in the same way as in a real night', () => {
  const night = readFileSync(`${WORKFLOWS}db-backup.yml`, 'utf8');
  const handed =
    /uses: actions\/upload-artifact@v4\n {8}with:\n {10}name: restore-key-[^]*?error\n/;
  const [here = 'nothing is handed out'] = handed.exec(text) ?? [];
  assert.ok(night.includes(here), here);
  const names = restore.steps.map(({ name, uses }) => name || uses);
  const place = (part: string): number => names.findIndex((name) => name.includes(part));
  // test-lock.sh asks GitHub for this step by its name.
  const STEP = 'Hand out the public half of the key';
  assert.ok(place('make the key') < names.indexOf(STEP));
  assert.ok(names.indexOf(STEP) < place('pnpm/action-setup'));
});
