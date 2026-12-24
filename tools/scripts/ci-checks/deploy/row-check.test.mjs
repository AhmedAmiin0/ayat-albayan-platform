// roll.sh reads one row with the server's settings before it replaces anything, and rollback.sh
// after such a refusal only puts the files back (docs/09 «Deploy roll», «Roll back»). Runs the
// real scripts against the fake docker of roll-fake.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at, ROLE_FILE, run } from '../roll-fake.mjs';

const CHECK =
  'docker compose -p ayat-albayan-staging run --rm --no-deps -T ayat-worker node dist/scripts/row-check.js';
const COPIES = ['ayat-api-a', 'ayat-api-b', 'ayat-api-c', 'ayat-api-d'];
const UP = ['ayat-worker', 'ayat-pdf', ...COPIES, 'ayat-lb'];
const MODES = [[], ['--no-build'], ['--env-only']];
const MARK = '.roll-untouched';
const REFUSED = /::error::the settings cannot read one row: nothing was replaced/;
const refusing = ['dist/scripts/row-check.js'];
const checks = (log) => log.filter((l) => l === CHECK).length;
const changes = (log) => log.filter((l) => / (up|stop|rm|restart|exec) /.test(l));

const LAYOUT = 'services:\n  ayat-lb:\n    image: caddy\n';
const lease = 'LABEL ayat.worker-lease="1"\n';
/** The folder after the swap of the workflow: the shipped files, the previous ones as *.old. */
const swapped = {
  'src/marker': 'new',
  'src.old/marker': 'previous',
  [`src.old/${ROLE_FILE.slice('src/'.length)}`]: '',
  'src.old/apps/api/Dockerfile': lease,
  'docker-compose.yml': `${LAYOUT}# new\n`,
  'docker-compose.yml.old': LAYOUT,
  '.api.sha': 'a\n',
};
const onlyFilesBack = (r) => {
  assert.equal(r.text('src/marker'), 'previous');
  assert.equal(r.text('src.bad/marker'), 'new');
  assert.equal(r.text('docker-compose.yml'), LAYOUT);
  assert.ok(!r.has(MARK));
};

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

test('refused: the image name goes back to the image of the running worker', () => {
  const r = run('roll.sh', { up: UP, fail: refusing });
  assert.equal(r.log.at(-1), 'docker tag img-old ayat-api:staging');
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

test('rollback after a refusal of the same shell: the files go back, no container is touched', () => {
  const r = run('rollback.sh', { up: UP, files: { ...swapped, [MARK]: `${process.pid}\n` } });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /nothing had been replaced/);
  assert.deepEqual(r.log, []);
  onlyFilesBack(r);
});

test('rollback with the mark of another run: rolls the previous version, without asking for a row', () => {
  for (const mark of ['1\n', '\n']) {
    const r = run('rollback.sh', { up: UP, files: { ...swapped, [MARK]: mark }, fail: refusing });
    assert.equal(r.code, 0, r.out);
    assert.ok(at(r.log, 'up -d --no-deps ayat-api-a') >= 0, r.log.join('\n'));
    assert.equal(checks(r.log), 0);
    onlyFilesBack(r);
  }
});

test("the workflow's one shell: a refused roll is rolled back by files alone", () => {
  const files = {
    ...swapped,
    'deploy.sh': 'cd "$(dirname "$0")"\n{ sh roll.sh || { sh rollback.sh || exit 3; exit 1; }; }\n',
  };
  const refused = run('deploy.sh', { up: UP, files, fail: refusing });
  assert.equal(refused.code, 1, refused.out);
  assert.deepEqual(changes(refused.log), []);
  onlyFilesBack(refused);
  const later = run('deploy.sh', { up: UP, files, fail: ['--force-recreate', 'ayat-worker=2'] });
  assert.equal(later.code, 3, 'a roll that failed later is rolled for real');
  assert.ok(changes(later.log).length > 0);
});

test('roll.sh clears an old mark first, even when it then refuses its arguments', () => {
  const files = { [MARK]: `${process.pid}\n` };
  const r = run('roll.sh', { args: ['--fast'], files });
  assert.equal(r.code, 2);
  assert.ok(!r.has(MARK));
});
