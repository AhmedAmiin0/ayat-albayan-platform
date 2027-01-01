// The guard that keeps emulator runs out of the owner's usage figures: a build or a run that could
// reach Expo's reporting host must fail the workflow.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const SCRIPT = join(import.meta.dirname, 'no-reports.sh');
const NOWHERE = 'http://127.0.0.1:9/';
const PROJECT = '00000000-0000-4000-8000-000000000000';

const check = (kind, file) => spawnSync('bash', [SCRIPT, kind, file], { encoding: 'utf8' });

/** An APK (a zip) holding only the app config the reporter reads its address from. */
function apk(eas) {
  const dir = mkdtempSync(join(tmpdir(), 'apk-'));
  mkdirSync(join(dir, 'assets'));
  writeFileSync(join(dir, 'assets/app.config'), JSON.stringify({ extra: { eas } }));
  execFileSync('zip', ['-q', 'app.apk', 'assets/app.config'], { cwd: dir });
  return join(dir, 'app.apk');
}

function logcat(...lines) {
  const file = join(mkdtempSync(join(tmpdir(), 'log-')), 'logcat.txt');
  writeFileSync(file, `${lines.join('\n')}\n`);
  return file;
}

const sending = (url) => `01-01 10:00:00.000 1 2 D EasObserve: Sending events to ${url}`;

test('an app whose reports go to a closed port on the phone passes', () => {
  const file = apk({ projectId: PROJECT, observe: { endpointUrl: NOWHERE } });
  assert.equal(check('apk', file).status, 0);
});

test('an app with no address of its own would report to Expo: refused', () => {
  const run = check('apk', apk({ projectId: PROJECT }));
  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error::/);
});

test('an app that reports to another host is refused', () => {
  const observe = { endpointUrl: 'https://o.expo.dev/' };
  assert.equal(check('apk', apk({ projectId: PROJECT, observe })).status, 1);
});

test('a file that is no app is refused', () => {
  assert.equal(check('apk', logcat('not a zip')).status, 1);
});

test('a run that tried only the closed port, or nothing, passes and says how often', () => {
  const run = check('log', logcat('other', sending(`${NOWHERE}${PROJECT}/v1/metrics`)));
  assert.equal(run.status, 0);
  assert.match(run.stdout, /1 tries/);
  assert.equal(check('log', logcat('other')).status, 0);
});

test('one try at any other host fails the run', () => {
  const lines = [sending(`${NOWHERE}x/v1/logs`), sending('https://o.expo.dev/x/v1/metrics')];
  assert.equal(check('log', logcat(...lines)).status, 1);
});

test('a missing or empty log proves nothing: refused', () => {
  assert.equal(check('log', '/no/such/file').status, 1);
  const file = logcat();
  writeFileSync(file, '');
  assert.equal(check('log', file).status, 1);
});
