import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { test } from 'node:test';
import { runSet } from '../testing/run-set.ts';

test('the folder of the data is made for its owner alone: the root key of the vault lies in it', () => {
  const { status, data } = runSet('start.sh');
  assert.equal(status, 0);
  assert.equal(statSync(data).mode & 0o777, 0o700);
});

test('red and no start when others can enter a folder of the data that is there', () => {
  for (const dataMode of [0o755, 0o750, 0o701]) {
    const { status, calls, log } = runSet('start.sh', { dataMode });
    assert.deepEqual([status, calls], [1, []]);
    assert.match(log, /::error::others can enter the folder of the data/);
  }
  assert.equal(runSet('start.sh', { dataMode: 0o700 }).status, 0);
});

test('red and no start with a door on every address of the machine', () => {
  for (const door of ['0.0.0.0', '::', '[::]', '0', '*']) {
    const { status, calls, log } = runSet('start.sh', { env: { SET_DOOR_ADDRESS: door } });
    assert.deepEqual([status, calls], [1, []], door);
    assert.match(log, /::error::SET_DOOR_ADDRESS/);
  }
  assert.equal(runSet('start.sh', { env: { SET_DOOR_ADDRESS: '10.0.0.2' } }).status, 0);
});
