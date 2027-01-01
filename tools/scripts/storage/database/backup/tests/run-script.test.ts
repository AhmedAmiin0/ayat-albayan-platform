import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runScript } from '../testing/run-script.ts';
import { DB_URL } from '../testing/secrets.ts';

test('a program without a stand-in is refused: no test reaches a real database or store', () => {
  const run = runScript('measure.sh', { env: { DB_URL, PSQL: 'psql' } });
  assert.equal(run.calls.length, 1);
  assert.match(run.calls[0] ?? '', /^psql /);
  assert.equal(run.outputs.mb, '');
});
