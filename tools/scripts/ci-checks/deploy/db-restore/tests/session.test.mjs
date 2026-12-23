// The documented steps run as one shell session, the way a person types them on a restore.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runSteps } from '../session.mjs';

const run = (steps, env = {}) => {
  const cwd = mkdtempSync(join(tmpdir(), 'restore-session-'));
  const asSteps = Object.entries(steps).map(([title, code]) => ({ title, code: `${code}\n` }));
  return { cwd, ...runSteps(asSteps, { cwd, env, stdio: 'ignore' }) };
};

test('a variable of one step reaches the next, and the target address comes back', () => {
  const r = run({
    first: 'name=kept\nexport TARGET_URL=postgresql://here',
    second: 'echo $name > out',
  });
  assert.deepEqual(r.failed, []);
  assert.equal(r.targetUrl, 'postgresql://here');
  assert.equal(readFileSync(join(r.cwd, 'out'), 'utf8'), 'kept\n');
});

test('without «set -e» every failing step is named and the rest still runs', () => {
  const r = run({
    one: 'false',
    two: 'echo x > out',
    three: 'exit_code() { return 3; }; exit_code',
  });
  assert.deepEqual(r.failed, ['one', 'three']);
  assert.equal(readFileSync(join(r.cwd, 'out'), 'utf8'), 'x\n');
});

test('with «set -e» the first failing step ends the session and is named', () => {
  const r = run({ start: 'set -euo pipefail', broken: 'false | cat\ntrue', after: 'echo x > out' });
  assert.deepEqual(r.failed, ['broken']);
  assert.throws(() => readFileSync(join(r.cwd, 'out')));
});

test('the target address is known even when a step ended the session', () => {
  const r = run({ start: 'set -e\nTARGET_URL=postgresql://half', broken: 'false' });
  assert.equal(r.targetUrl, 'postgresql://half');
  assert.deepEqual(r.failed, ['broken']);
});

test('no target address: an empty one, never the one of the caller', () => {
  process.env.TARGET_URL = 'postgresql://production';
  const r = run({ only: 'true' });
  delete process.env.TARGET_URL;
  assert.equal(r.targetUrl, '');
});
