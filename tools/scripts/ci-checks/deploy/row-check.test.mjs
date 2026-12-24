// roll.sh reads one row with the server's settings before it replaces anything (docs/09
// «Row check»); what rollback.sh then does: row-check-rollback.test.mjs. Runs the real scripts
// against the fake docker of roll-fake.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at, run } from '../roll-fake.mjs';
import { changes, CHECK, checks, MARK, refusing, UP } from './row-check.fixture.mjs';

const MODES = [[], ['--no-build'], ['--env-only']];
const REFUSED = /::error::the settings cannot read one row: nothing was replaced/;

test('every mode asks for the row once, after the build and before anything starts', () => {
  for (const args of MODES) {
    const r = run('roll.sh', { args, up: UP });
    assert.equal(r.code, 0, r.out);
    assert.equal(checks(r.log), 1, r.log.join('\n'));
    assert.ok(at(r.log, CHECK) > at(r.log, ' build ayat-worker'));
    assert.ok(at(r.log, CHECK) < at(r.log, ' up -d '));
    assert.ok(!r.has(MARK));
  }
});

test('refused: three tries, then the roll ends with nothing replaced', () => {
  for (const args of MODES) {
    const r = run('roll.sh', { args, up: UP, files: { '.api.sha': 'a\n' }, fail: refusing });
    assert.equal(r.code, 1);
    assert.match(r.out, REFUSED);
    assert.equal(checks(r.log), 3);
    assert.deepEqual(changes(r.log), [], r.log.join('\n'));
    assert.ok(!r.has('.api.sha'), 'the next deploy builds');
    assert.equal(r.text(MARK)?.trim(), String(process.pid));
  }
});

test('a short outage: a later try that reads its row lets the roll go on, 5 seconds after the last', () => {
  for (const refusals of [1, 2]) {
    const r = run('roll.sh', { up: UP, refusals });
    assert.equal(r.code, 0, r.out);
    assert.equal(checks(r.log), refusals + 1);
    assert.deepEqual(r.sleeps.slice(0, refusals), Array(refusals).fill('5'));
  }
});

test('the check leaves the input of the shell alone: the workflow sends its commands there', () => {
  const files = { 'piped.sh': 'cd "$(dirname "$0")" && echo left | { sh roll.sh; cat; }\n' };
  assert.match(run('piped.sh', { up: UP, files }).out, /^left$/m);
});

test('refused: the image name goes back to the image of the running worker', () => {
  const r = run('roll.sh', { up: UP, fail: refusing });
  assert.equal(r.log.at(-1), 'docker tag img-old ayat-api:staging');
  const files = { '.fake/more-ayat-worker': 'id-ayat-worker-2\n' };
  const two = run('roll.sh', { up: UP, files, fail: refusing });
  assert.equal(two.log.at(-1), 'docker tag img-old ayat-api:staging');
  assert.equal(two.log.at(-2), 'docker inspect -f {{.Image}} id-ayat-worker');
  const none = run('roll.sh', { fail: refusing });
  assert.ok(at(none.log, 'docker tag') < 0, 'no worker runs: no image to go back to');
  assert.match(none.out, REFUSED);
});

test('refused, and the name cannot be put back: still nothing replaced, and the log says so', () => {
  const r = run('roll.sh', { up: UP, fail: [...refusing, 'tag img-old'] });
  assert.equal(r.code, 1);
  assert.match(r.out, /::warning::ayat-api:staging still names the refused image/);
  assert.equal(r.text(MARK)?.trim(), String(process.pid));
});

test('ROW_CHECK=no: the roll does not ask', () => {
  const files = { 'by-hand.sh': 'cd "$(dirname "$0")" && ROW_CHECK=no sh roll.sh\n' };
  const r = run('by-hand.sh', { up: UP, files, fail: refusing });
  assert.equal(r.code, 0, r.out);
  assert.equal(checks(r.log), 0);
});

test('roll.sh clears an old mark first, even when it then refuses its arguments', () => {
  const files = { [MARK]: `${process.pid}\n` };
  const r = run('roll.sh', { args: ['--fast'], files });
  assert.equal(r.code, 2);
  assert.ok(!r.has(MARK));
});
