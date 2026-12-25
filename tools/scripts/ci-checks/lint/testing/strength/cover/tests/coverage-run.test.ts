import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coverageArgs, runnerOf } from '../coverage-run.ts';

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

test('the web is measured as it was written, without what the React Compiler adds', () => {
  const run = { files: ['src/a.ts'], tests: ['src/a.test.ts'], out: '/tmp/out' };
  assert.ok(coverageArgs('vitest', run).join(' ').includes('--mode coverage'));
});
