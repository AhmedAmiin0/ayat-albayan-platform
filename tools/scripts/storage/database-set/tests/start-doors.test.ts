import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { GOOD, runSet } from '../testing/run-set.ts';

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

const REFUSED = [
  ...['0.0.0.0', '0', '0x0', '*', '::', '[::]', '::0', '[::0]', '0:0:0:0:0:0:0:0'],
  ...['8.8.8.8', '172.15.0.1', '172.32.0.1', '192.169.0.1', '100.63.0.1', '100.128.0.1'],
  ...['127.0.0.2', '10.0.0', '10.0.0.256', '10.0.0.2 ', '10.0.0.2:80', 'localhost', 'fd00::1'],
];
const TAKEN = [
  ...['127.0.0.1', '10.0.0.2', '172.16.0.1', '172.31.255.254', '192.168.1.9'],
  ...['100.64.0.1', '100.127.255.254'],
];

test('the door opens on this machine or on a private address, on nothing else', () => {
  for (const door of REFUSED) {
    const { status, calls, log } = runSet('start.sh', { env: { SET_DOOR_ADDRESS: door } });
    assert.deepEqual([status, calls], [1, []], door);
    assert.match(log, /::error::SET_DOOR_ADDRESS/);
  }
  for (const door of TAKEN)
    assert.equal(runSet('start.sh', { env: { SET_DOOR_ADDRESS: door } }).status, 0, door);
});

test('the keys file holds keys alone: a setting of the set in it would pass unseen', () => {
  for (const line of [
    'SET_DOOR_ADDRESS=0.0.0.0',
    'export SET_DOOR_ADDRESS=0.0.0.0',
    '  SET_DOOR_ADDRESS = 0.0.0.0',
    'SET_DOOR_ADDRESS: 0.0.0.0',
    'SET_API_PORT=80',
    'SET_FILES_DOOR=open',
    'SET_POSTGRES=another/image',
    'COMPOSE_PROJECT_NAME=other',
  ]) {
    const keys = (text: string): string => `${text}${line}\n`;
    const { status, calls, log } = runSet('start.sh', { keys });
    assert.deepEqual([status, calls], [1, []], line);
    assert.match(log, /::error::the file with the keys may hold keys only/);
  }
});

test('a name of docker compose in the shell changes nothing: the project stays ours', () => {
  const env = {
    COMPOSE_PROJECT_NAME: 'other',
    COMPOSE_FILE: '/other.yml',
    COMPOSE_PROFILES: 'other',
    COMPOSE_REMOVE_ORPHANS: 'true',
  };
  const docker = `printenv ${Object.keys(env).join(' ')} >> "$TRIAL/seen"\n${GOOD}`;
  for (const script of ['start.sh', 'stop.sh', 'update.sh']) {
    const { status, calls, trial } = runSet(script, { env, docker });
    assert.equal(status, 0, script);
    const ours = calls.filter((call) => call.startsWith('compose '));
    assert.ok(
      ours.length > 0 && ours.every((call) => call.startsWith('compose -p ayat-database ')),
    );
    assert.equal(readFileSync(join(trial, 'seen'), 'utf8'), '', script);
  }
});
