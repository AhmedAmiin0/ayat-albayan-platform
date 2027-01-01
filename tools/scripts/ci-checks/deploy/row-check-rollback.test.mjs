// rollback.sh after a roll that replaced nothing only puts the files back (docs/09 «Row check»,
// «Roll back»); after any other failure it rolls. Runs the real scripts against roll-fake.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at, ROLE_FILE, run } from '../roll-fake.mjs';
import { changes, checks, MARK, refusing, UP } from './row-check.fixture.mjs';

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
/** The API step of the workflow. */
const ONE_SHELL =
  'cd "$(dirname "$0")"\n{ sh roll.sh || { sh rollback.sh || exit 3; exit 1; }; }\n';
const onlyFilesBack = (r) => {
  assert.equal(r.text('src/marker'), 'previous');
  assert.equal(r.text('src.bad/marker'), 'new');
  assert.equal(r.text('docker-compose.yml'), LAYOUT);
  assert.ok(!r.has(MARK));
};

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
  const files = { ...swapped, 'deploy.sh': ONE_SHELL };
  const refused = run('deploy.sh', { up: UP, files, fail: refusing });
  assert.equal(refused.code, 1, refused.out);
  assert.deepEqual(changes(refused.log), []);
  onlyFilesBack(refused);
  const later = run('deploy.sh', { up: UP, files, fail: ['--force-recreate', 'ayat-worker=2'] });
  assert.equal(later.code, 3, 'a roll that failed later is rolled for real');
  assert.ok(changes(later.log).length > 0);
});

test('a build that fails has replaced nothing either: files alone, no roll with an unread .env', () => {
  const files = { ...swapped, 'deploy.sh': ONE_SHELL };
  const r = run('deploy.sh', { up: UP, files, fail: [' build ayat-worker'] });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /::error::the image did not build: nothing was replaced/);
  assert.deepEqual(changes(r.log), []);
  assert.equal(checks(r.log), 0);
  onlyFilesBack(r);
});

test('a refused first deploy: no previous files, and rollback.sh still says nothing was replaced', () => {
  const files = { 'src/marker': 'new', 'deploy.sh': ONE_SHELL };
  const r = run('deploy.sh', { files, fail: refusing });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /no previous files/);
  assert.equal(r.text('src/marker'), 'new');
  assert.ok(!r.has(MARK));
});

test('the build of a rollback that rolls: it fails without claiming that nothing was replaced', () => {
  const files = { ...swapped, 'deploy.sh': ONE_SHELL };
  const second = 'if [ "$ROW_CHECK" = no ]; then exit 1; fi';
  const r = run('deploy.sh', {
    up: UP,
    files,
    fail: ['up -d --no-deps ayat-api-a'],
    onBuild: second,
  });
  assert.equal(r.code, 3, r.out);
  assert.match(r.out, /::error::the image did not build: .*two versions may be running/);
  assert.doesNotMatch(r.out, /nothing was replaced/);
  assert.ok(!r.has(MARK));
});
