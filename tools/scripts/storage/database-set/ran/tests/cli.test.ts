import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../cli.ts', import.meta.url));

function run(statuses: Readonly<Record<string, string>>, ...asked: readonly string[]) {
  const report = join(mkdtempSync(join(tmpdir(), 'set-ran-')), 'ran.json');
  const specs = Object.entries(statuses).map(([file, status]) => ({
    title: 'one',
    file: `platform/${file}`,
    tests: [{ status }],
  }));
  writeFileSync(report, JSON.stringify({ suites: [{ specs }] }));
  const words = ['--import', 'tsx', CLI, report, ...asked];
  const { status, stderr } = spawnSync(process.execPath, words, { encoding: 'utf8' });
  return { status, stderr };
}

const OWN = 'database-set.api.spec.ts';
const JOURNEY = 'journey-2-report.spec.ts';

test('green when each file that was asked for ran', () => {
  const { status } = run({ [OWN]: 'expected', [JOURNEY]: 'flaky' }, JOURNEY, OWN);
  assert.equal(status, 0);
});

test('red when one is not in the report, was skipped, or no file is named', () => {
  assert.match(run({ [OWN]: 'expected' }, JOURNEY, OWN).stderr, /::error::journey-2-report/);
  assert.equal(run({ [OWN]: 'expected' }, JOURNEY, OWN).status, 1);
  assert.equal(run({ [OWN]: 'skipped' }, OWN).status, 1);
  assert.equal(run({ [OWN]: 'expected' }).status, 1);
});

test('red when a spec of the set itself needed a second try', () => {
  assert.equal(run({ [OWN]: 'flaky' }, OWN).status, 1);
});
