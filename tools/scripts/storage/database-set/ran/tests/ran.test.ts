import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missing } from '../index.ts';

type Status = 'expected' | 'skipped' | 'flaky' | 'unexpected';
const spec = (file: string, ...statuses: readonly Status[]) => ({
  title: file,
  specs: [],
  suites: [
    {
      title: 'inner',
      specs: statuses.map((status) => ({ title: status, file, tests: [{ status }] })),
    },
  ],
});
const report = (...suites: readonly object[]) => ({ config: {}, suites });
const OWN = 'platform/database-set.api.spec.ts';
const JOURNEY = 'teaching/journey-2-report.spec.ts';
const ASKED = { journeys: ['journey-2-report.spec.ts'], own: ['database-set.api.spec.ts'] };

test('nothing is missing when each file ran', () => {
  const all = report(spec(OWN, 'expected', 'expected'), spec(JOURNEY, 'expected', 'flaky'));
  assert.deepEqual(missing(all, ASKED), []);
});

test('one skipped test is missing, also when the others of its file ran', () => {
  const half = report(spec(OWN, 'expected', 'skipped'), spec(JOURNEY, 'expected', 'skipped'));
  assert.deepEqual(missing(half, ASKED), [
    'journey-2-report.spec.ts: «skipped» is skipped',
    'database-set.api.spec.ts: «skipped» is skipped',
  ]);
});

test('a test of the set that needed a second try is told', () => {
  const twice = report(spec(OWN, 'flaky'), spec(JOURNEY, 'flaky'));
  assert.deepEqual(missing(twice, ASKED), ['database-set.api.spec.ts: «flaky» is flaky']);
});

test('a journey that was skipped whole is missing', () => {
  const skipped = report(spec(OWN, 'expected'), spec(JOURNEY, 'skipped'));
  assert.ok(missing(skipped, ASKED).includes('journey-2-report.spec.ts: no test ran'));
});

test('a file that is not in the report at all is missing', () => {
  assert.deepEqual(missing(report(), ASKED), [
    'journey-2-report.spec.ts: no test ran',
    'database-set.api.spec.ts: no test ran',
  ]);
});
