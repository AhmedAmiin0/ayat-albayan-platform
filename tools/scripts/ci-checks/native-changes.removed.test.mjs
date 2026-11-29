// A dependency that was REMOVED is no native change for an OTA: the installed binary still has the
// module and the new JavaScript no longer imports it. Added or re-versioned ones still need an APK.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { nativeChanges } from './native-changes.mjs';
import { removedDependencies, removedInfo } from './native/removed.mjs';

const SCRIPT = fileURLToPath(new URL('./native-changes.mjs', import.meta.url));
const APP = JSON.stringify({ expo: { version: '0.8.0', plugins: [] } });
const pkg = (dependencies) => JSON.stringify({ dependencies });
const snap = (dependencies) => ({ appJson: APP, appConfig: 'x', pkg: pkg(dependencies) });

test('removedDependencies lists what the new package.json dropped', () => {
  assert.deepEqual(removedDependencies(snap({ a: '1', b: '1' }), snap({ a: '2' })), ['b']);
  assert.deepEqual(removedDependencies(snap({ a: '1' }), snap({ a: '1', c: '1' })), []);
});

test('removedInfo prints one information line per dropped dependency', () => {
  assert.deepEqual(removedInfo(snap({ a: '1', b: '1' }), snap({ a: '1' })), [
    'info: dependency b was removed; the binary keeps it, so an OTA is still enough',
  ]);
  assert.deepEqual(removedInfo(snap({ a: '1' }), snap({ a: '1' })), []);
});

test('a removed native dependency is not reported; an added or re-versioned one still is', () => {
  assert.deepEqual(nativeChanges(snap({ 'expo-camera': '1' }), snap({})), []);
  assert.deepEqual(nativeChanges(snap({}), snap({ 'expo-camera': '1' })), [
    'dependency expo-camera: (none) -> 1',
  ]);
  assert.deepEqual(nativeChanges(snap({ 'expo-camera': '1' }), snap({ 'expo-camera': '2' })), [
    'dependency expo-camera: 1 -> 2',
  ]);
});

test('a removal in a fingerprint app is still reported: it changes the runtime version', () => {
  const app = { version: '1.0.0', plugins: [], runtimeVersion: { policy: 'fingerprint' } };
  const appJson = JSON.stringify({ expo: app });
  const family = (dependencies) => ({ ...snap(dependencies), appJson });
  const [before, after] = [family({ 'expo-camera': '1' }), family({})];
  assert.deepEqual(nativeChanges(before, after), ['dependency expo-camera: 1 -> (removed)']);
  assert.deepEqual(removedInfo(before, after), []);
});

test('a dependency moved to devDependencies is still installed, so still reported', () => {
  const after = {
    ...snap({}),
    pkg: JSON.stringify({ dependencies: {}, devDependencies: { 'expo-camera': '2' } }),
  };
  const before = snap({ 'expo-camera': '1' });
  assert.deepEqual(nativeChanges(before, after), ['dependency expo-camera: 1 -> (removed)']);
  assert.deepEqual(removedDependencies(before, after), []);
});

/** A repo whose 2nd commit has `after` as the staff app's dependencies; returns the 1st commit. */
function repo(before, after) {
  const dir = mkdtempSync(join(tmpdir(), 'native-removed-'));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  const file = join(dir, 'apps/staff-mobile/package.json');
  const write = (dependencies) => writeFileSync(file, pkg(dependencies));
  mkdirSync(join(dir, 'apps/staff-mobile'), { recursive: true });
  writeFileSync(join(dir, 'apps/staff-mobile/app.json'), APP);
  write(before);
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'one');
  const first = git('rev-parse', 'HEAD');
  write(after);
  git('add', '.');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'two');
  return { dir, first };
}

test('the guard exits 0 and prints an info line when a dependency was removed', () => {
  const { dir, first } = repo({ 'expo-camera': '1', a: '1' }, { a: '1' });
  const run = spawnSync('node', [SCRIPT, first], { cwd: dir, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /info: dependency expo-camera was removed/);
  assert.match(run.stdout, /no native change/);
});

test('the guard still exits 1 for an added dependency', () => {
  const { dir, first } = repo({}, { 'expo-camera': '1' });
  const run = spawnSync('node', [SCRIPT, first], { cwd: dir, encoding: 'utf8' });
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /native change since .*dependency expo-camera: \(none\) -> 1/);
});

test('removing one dependency while changing another version exits 1 and still prints the info', () => {
  const { dir, first } = repo({ 'expo-camera': '1', a: '1' }, { a: '2' });
  const run = spawnSync('node', [SCRIPT, first], { cwd: dir, encoding: 'utf8' });
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /info: dependency expo-camera was removed/);
});
