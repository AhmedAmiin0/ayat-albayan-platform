// The OTA guard's last build: the newest of the last EAS cloud build and the last runner build
// (eas build --local, known only by its release tag or by this run's own build).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTagsOf, lastBuild, lastTagged, parseTags } from './last-build.mjs';

const sha = (c) => c.repeat(40);
const tags = [
  { name: 'aab-family-production-v1.0.0-b9', sha: sha('a') },
  { name: 'aab-family-production-v1.0.0-b12', sha: sha('b') },
  { name: 'mobile-family-v1.0.0-b40', sha: sha('c') },
  { name: 'mobile-v0.3.0-b57', sha: sha('d') },
  { name: 'mobile-stripe-test-v0.3.0-b58', sha: sha('e') },
  { name: 'ota-family-production-2026.11.22-1', sha: sha('f') },
  { name: 'aab-staff-production-v0.4.0-b60', sha: sha('6') },
];
const TIME = {
  [sha('a')]: 1,
  [sha('b')]: 5,
  [sha('9')]: 3,
  [sha('8')]: 9,
  [sha('d')]: 2,
  [sha('6')]: 7,
};
const timeOf = (c) => TIME[c] ?? Number.NEGATIVE_INFINITY;

test('each app and profile reads the tag families its release steps write', () => {
  assert.deepEqual(buildTagsOf('family', 'production'), [
    { kind: 'aab', profile: 'family-production' },
  ]);
  assert.deepEqual(buildTagsOf('family', 'preview'), [{ kind: 'apk', profile: 'family' }]);
  assert.deepEqual(buildTagsOf('staff', 'preview'), [
    { kind: 'apk', profile: 'preview' },
    { kind: 'aab', profile: 'staff-production' },
  ]);
  assert.deepEqual(buildTagsOf('staff', 'stripe-test'), [{ kind: 'apk', profile: 'stripe-test' }]);
  assert.deepEqual(buildTagsOf('staff', 'production'), []);
});

test('the last tagged build is the highest run of each of its families', () => {
  assert.deepEqual(lastTagged(tags, 'family', 'production'), [sha('b')]);
  assert.deepEqual(lastTagged(tags, 'family', 'preview'), [sha('c')]);
  assert.deepEqual(lastTagged(tags, 'staff', 'preview'), [sha('d'), sha('6')]);
  assert.deepEqual(lastTagged(tags, 'staff', 'stripe-test'), [sha('e')]);
  assert.deepEqual(lastTagged([], 'family', 'production'), []);
  assert.deepEqual(lastTagged(tags, 'staff', 'production'), []);
});

test('a staff preview update compares with the staff play build when it is newer', () => {
  const pick = lastBuild({ eas: '', tags, app: 'staff', profile: 'preview' }, timeOf);
  assert.deepEqual(pick, { commit: sha('6'), source: 'release tag' });
});

test('a staff preview apk newer than the play build stays the one compared', () => {
  const newer = [...tags, { name: 'mobile-v0.4.0-b61', sha: sha('8') }];
  const pick = lastBuild({ eas: '', tags: newer, app: 'staff', profile: 'preview' }, timeOf);
  assert.deepEqual(pick, { commit: sha('8'), source: 'release tag' });
});

test('a runner build newer than the last EAS build is the one compared', () => {
  const pick = lastBuild({ eas: sha('9'), tags, app: 'family', profile: 'production' }, timeOf);
  assert.deepEqual(pick, { commit: sha('b'), source: 'release tag' });
});

test('an EAS build newer than the last tag stays the one compared', () => {
  const pick = lastBuild({ eas: sha('8'), tags, app: 'family', profile: 'production' }, timeOf);
  assert.deepEqual(pick, { commit: sha('8'), source: 'EAS build list' });
});

test('this run\'s own runner build (action both, not tagged yet) wins', () => {
  const opts = { eas: sha('9'), justBuilt: sha('8'), tags, app: 'family', profile: 'production' };
  assert.deepEqual(lastBuild(opts, timeOf), { commit: sha('8'), source: 'this run' });
});

test('no EAS build: the tag alone; nothing at all: empty, so the guard refuses', () => {
  const only = lastBuild({ eas: '', tags, app: 'family', profile: 'production' }, timeOf);
  assert.equal(only.commit, sha('b'));
  assert.deepEqual(lastBuild({ eas: '', tags: [], app: 'family', profile: 'production' }, timeOf), {
    commit: '',
    source: 'none',
  });
});

test('a commit missing from history never beats a known one', () => {
  const pick = lastBuild({ eas: sha('7'), tags, app: 'family', profile: 'production' }, timeOf);
  assert.equal(pick.commit, sha('b'));
  const alone = lastBuild({ eas: sha('7'), tags: [], app: 'family', profile: 'production' }, timeOf);
  assert.equal(alone.commit, sha('7'), 'still compared: native-changes.mjs then decides');
});

test('parseTags reads lightweight and annotated tags (the commit, not the tag object)', () => {
  const out = [
    `mobile-v0.3.0-b57  ${sha('d')}`,
    `aab-family-production-v1.0.0-b12 ${sha('b')} ${sha('0')}`,
    '',
  ].join('\n');
  assert.deepEqual(parseTags(out), [
    { name: 'mobile-v0.3.0-b57', sha: sha('d') },
    { name: 'aab-family-production-v1.0.0-b12', sha: sha('b') },
  ]);
});
