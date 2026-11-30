import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runMoveCli } from '../cli.mjs';

const FILES = new Map([
  ['apps/staff-mobile/src/x/x.ts', "export type Mode = 'a';\nexport const n = 1;\n"],
]);
const PLAN = [
  { op: 'replace', from: 'apps/staff-mobile/src/x/x.ts', name: 'Mode', specifier: '@ab/core' },
];

function harness() {
  const logs = [];
  const written = new Map();
  const io = {
    log: (line) => logs.push(line),
    readFiles: () => FILES,
    readPlan: () => PLAN,
    writeFile: (path, text) => written.set(path, text),
  };
  return { io, logs, written };
}

test('lists the files a plan changes and writes nothing without --write', () => {
  const { io, logs, written } = harness();
  assert.equal(runMoveCli(['--plan', 'p.json'], io), 0);
  assert.deepEqual(logs, ['apps/staff-mobile/src/x/x.ts', 'shared-types move: 1 file (dry run)']);
  assert.equal(written.size, 0);
});

test('writes every changed file with --write', () => {
  const { io, written } = harness();
  assert.equal(runMoveCli(['--plan', 'p.json', '--write'], io), 0);
  assert.equal(written.get('apps/staff-mobile/src/x/x.ts'), 'export const n = 1;\n');
});

test('prints the usage for flags it does not know', () => {
  const { io, logs } = harness();
  assert.equal(runMoveCli(['--all'], io), 2);
  assert.match(logs[0] ?? '', /^usage: pnpm shared-types:move/);
});
