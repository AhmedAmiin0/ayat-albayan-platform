import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coverageArgs, readSummary, runnerOf } from '../coverage-run.ts';

test('a workspace with a jest config runs jest, any other vitest', () => {
  assert.equal(runnerOf(['src', 'jest.config.cjs']), 'jest');
  assert.equal(runnerOf(['src', 'vitest.config.mts']), 'vitest');
  assert.equal(runnerOf(['src', 'vite.config.ts']), 'vitest');
});

test('a workspace without tests has no runner', () => assert.equal(runnerOf(['src']), null));

test('only the given tests run, and only the files are measured', () => {
  const run = { files: ['src/a.ts', 'src/b.ts'], tests: ['src/a.test.ts'], out: '/tmp/out' };
  const vitest = coverageArgs('vitest', run);
  assert.deepEqual(vitest.slice(0, 2), ['vitest', 'run']);
  assert.equal(vitest.at(-1), 'src/a.test.ts');
  assert.ok(vitest.includes('--coverage.include=src/a.ts'));
  assert.ok(vitest.includes('--coverage.include=src/b.ts'));
  assert.ok(vitest.includes('--coverage.reportsDirectory=/tmp/out'));
  const jest = coverageArgs('jest', run);
  assert.deepEqual(jest.slice(0, 3), ['jest', '--runTestsByPath', 'src/a.test.ts']);
  assert.ok(jest.includes('--collectCoverageFrom=src/b.ts'));
  assert.ok(jest.includes('--coverageDirectory=/tmp/out'));
});

const summary = (pct: number) => ({ lines: { pct }, branches: { pct } });

test('the summary is read per file, a file it does not name counts as untested', () => {
  const json = { total: summary(50), '/repo/packages/money/src/a.ts': summary(95) };
  const changes = [
    { file: 'packages/money/src/a.ts', added: true },
    { file: 'packages/money/src/b.ts', added: false },
  ];
  assert.deepEqual(readSummary(json, '/repo', changes), [
    { file: 'packages/money/src/a.ts', added: true, lines: 95, branches: 95 },
    { file: 'packages/money/src/b.ts', added: false, lines: 0, branches: 0 },
  ]);
});

test('a run that loaded none of the files has no shares to read', () => {
  const json = { total: { lines: { pct: 'Unknown' }, branches: { pct: 'Unknown' } } };
  const changes = [{ file: 'packages/money/src/a.ts', added: true }];
  assert.equal(readSummary(json, '/repo', changes)[0]?.lines, 0);
  assert.equal(readSummary({}, '/repo', changes)[0]?.lines, 0);
});
