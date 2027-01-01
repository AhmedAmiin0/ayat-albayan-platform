import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compose } from '../testing/set.ts';
import { limitsOf, memoryTable, peaks, troubles } from './index.ts';

const LIMITS = {
  'ayat-database-db-1': { part: 'db', limit: 2048 },
  'realtime-dev.supabase-realtime': { part: 'realtime', limit: 640 },
};
const SAMPLES = `ayat-database-db-1 512.5MiB / 2GiB
realtime-dev.supabase-realtime 200MiB / 640MiB
ayat-database-db-1 1.25GiB / 2GiB
realtime-dev.supabase-realtime 900KiB / 640MiB
ayat-database-db-1 700MiB / 2GiB
`;
const RUNNING = `/ayat-database-db-1 running false 0
/realtime-dev.supabase-realtime running false 0
`;

test('the limits are those of compose.yml, under the names docker gives', () => {
  const limits = limitsOf(compose);
  assert.deepEqual(limits['ayat-database-db-1'], { part: 'db', limit: 2048 });
  assert.deepEqual(limits['realtime-dev.supabase-realtime'], { part: 'realtime', limit: 640 });
  assert.equal(Object.keys(limits).length, 6);
});

test('the highest sample of each part counts, in MB, whatever the unit', () => {
  assert.deepEqual(peaks(SAMPLES, LIMITS), [
    { part: 'db', peak: 1280, limit: 2048 },
    { part: 'realtime', peak: 200, limit: 640 },
  ]);
});

test('a line that is no sample is left out, one with an unknown unit is an error', () => {
  const [db] = peaks(`${SAMPLES}ayat-database-db-1 -- / --\nother-container 9GiB / 9GiB\n`, LIMITS);
  assert.equal(db?.peak, 1280);
  assert.throws(() => peaks('ayat-database-db-1 5TiB / 6TiB\n', LIMITS), /unit/);
});

test('all is well: nothing to tell', () => {
  assert.deepEqual(troubles(peaks(SAMPLES, LIMITS), RUNNING), []);
});

test('a part over 90 % of its limit is told; exactly 90 % is not', () => {
  const near = [
    { part: 'db', peak: 900, limit: 1000 },
    { part: 'rest', peak: 901, limit: 1000 },
  ];
  assert.deepEqual(troubles(near, ''), ['rest took 901 of 1000 MB: over 90 %']);
});

test('a part without a sample is told, not left out of the table', () => {
  const parts = peaks('ayat-database-db-1 5MiB / 2GiB\n', LIMITS);
  assert.deepEqual(troubles(parts, RUNNING), ['realtime was never measured']);
});

for (const [name, state] of [
  ['killed for memory', 'running true 0'],
  ['started again', 'running false 2'],
  ['not running', 'exited false 0'],
] as const)
  test(`a part that was ${name} is told`, () => {
    const [told = '', ...rest] = troubles(
      peaks(SAMPLES, LIMITS),
      RUNNING.replace('realtime running false 0', `realtime ${state}`),
    );
    assert.deepEqual(rest, []);
    assert.match(told, /^realtime-dev\.supabase-realtime .*/);
  });

test('a part that docker no longer knows is told', () => {
  const [first = ''] = RUNNING.split('\n');
  assert.deepEqual(troubles(peaks(SAMPLES, LIMITS), first, LIMITS), [
    'realtime-dev.supabase-realtime is gone',
  ]);
});

test('the table has a line for each part and the sum of all', () => {
  assert.equal(
    memoryTable(peaks(SAMPLES, LIMITS)),
    `| Part | Peak MB | Limit MB | Of the limit |
|---|---:|---:|---:|
| db | 1280 | 2048 | 63 % |
| realtime | 200 | 640 | 31 % |
| **all** | **1480** | **2688** | **55 %** |
`,
  );
});
