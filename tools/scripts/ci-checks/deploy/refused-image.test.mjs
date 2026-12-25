// After a refused deploy ayat-api:staging names the running image again, or no roll without a
// build starts it (docs/09 «Row check»). Runs the real scripts against roll-fake.mjs, whose docker
// no longer finds an image by id once a build has taken its name.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at, run } from '../roll-fake.mjs';
import { changes, checks, MARK, refusing, UP } from './row-check.fixture.mjs';

const REFUSED = '.image-refused';
const NO_WAY_BACK = 'tag ayat-api:before';
const refusedFiles = { [REFUSED]: '', '.fake/name-before': 'img-old\n' };

test('refused, or not built: the name goes back to the image that runs', () => {
  for (const bad of [refusing[0], ' build ayat-worker']) {
    const r = run('roll.sh', { up: UP, fail: [bad] });
    assert.equal(r.code, 1);
    assert.equal(r.names.staging, 'img-old', r.log.join('\n'));
    assert.ok(!r.has(REFUSED));
  }
});

test('refused without a build: the names were never moved and stay', () => {
  for (const mode of ['--env-only', '--no-build']) {
    const r = run('roll.sh', { args: [mode], up: UP, fail: refusing });
    assert.equal(r.code, 1);
    assert.ok(at(r.log, 'docker tag') < 0, r.log.join('\n'));
    assert.ok(!r.has(REFUSED));
  }
});

test('the name cannot go back: later rolls without a build refuse before they ask for a row', () => {
  const refused = run('roll.sh', { up: UP, fail: [...refusing, NO_WAY_BACK] });
  assert.equal(refused.names.staging, 'img-new');
  assert.match(refused.out, /::warning::ayat-api:staging still names the refused image/);
  assert.ok(refused.has(REFUSED));
  assert.equal(refused.text(MARK)?.trim(), String(process.pid));
  for (const mode of ['--env-only', '--no-build']) {
    const r = run('roll.sh', { args: [mode], up: UP, files: refusedFiles });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /::error::ayat-api:staging names a refused image, deploy with a build/);
    assert.deepEqual([changes(r.log), checks(r.log)], [[], 0]);
    assert.ok(r.has(REFUSED));
  }
});

test('the next build keeps the older, good image, never the refused one', () => {
  const files = { ...refusedFiles };
  const again = run('roll.sh', { up: UP, files, fail: refusing });
  assert.ok(at(again.log, 'tag ayat-api:staging') < 0, again.log.join('\n'));
  assert.equal(again.names.staging, 'img-old');
  assert.ok(!again.has(REFUSED));
});

test('a good roll ends with one name and no refusal', () => {
  for (const files of [{}, refusedFiles]) {
    const r = run('roll.sh', { up: UP, files });
    assert.equal(r.code, 0, r.out);
    assert.deepEqual(r.names, { staging: 'img-new', before: undefined });
    assert.ok(!r.has(REFUSED));
  }
});

test('a first deploy has no image to keep: refused, its image never starts without a build', () => {
  const r = run('roll.sh', { fail: refusing });
  assert.equal(r.code, 1);
  assert.match(r.out, /the settings cannot read one row: nothing was replaced/);
  assert.ok(r.has(REFUSED));
  assert.equal(run('roll.sh', {}).code, 0, 'a good one rolls');
});
