// The guard that keeps emulator builds away from every update channel, with the loader still on.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const SCRIPT = join(import.meta.dirname, 'no-updates.sh');
const NOWHERE = 'http://127.0.0.1:9/';
const GOOD = { ENABLED: true, EXPO_UPDATES_CHECK_ON_LAUNCH: 'NEVER', EXPO_UPDATE_URL: NOWHERE };

const attr = (name, value, id) =>
  `        A: http://schemas.android.com/apk/res/android:${name}(${id})=${value}`;
const shown = (value) => (typeof value === 'string' ? `"${value}" (Raw: "${value}")` : value);
const metaData = ([name, value]) =>
  [
    '      E: meta-data (line=30)',
    attr('name', shown(`expo.modules.updates.${name}`), '0x01010003'),
    attr('value', shown(value), '0x01010024'),
  ].join('\n');

/** A stand-in for aapt2 that prints the manifest tree of an app with these update values. */
function check(values) {
  const aapt2 = join(mkdtempSync(join(tmpdir(), 'aapt2-')), 'aapt2');
  const tree = Object.entries(values).map(metaData).join('\n');
  writeFileSync(aapt2, `#!/usr/bin/env bash\ncat <<'TREE'\n${tree}\nTREE\n`);
  chmodSync(aapt2, 0o755);
  const env = { ...process.env, AAPT2: aapt2 };
  return spawnSync('bash', [SCRIPT, 'family.apk'], { encoding: 'utf8', env });
}

test('a loader that is on, never checks and knows only a closed port passes and is shown', () => {
  const run = check(GOOD);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /family\.apk ENABLED=true/);
  assert.match(run.stdout, /EXPO_UPDATE_URL=http:\/\/127\.0\.0\.1:9\//);
});

test('a loader that is off would hide how the store build starts: refused', () => {
  assert.equal(check({ ...GOOD, ENABLED: false }).status, 1);
});

test('a check on launch, another address or a missing value is refused', () => {
  assert.equal(check({ ...GOOD, EXPO_UPDATES_CHECK_ON_LAUNCH: 'ALWAYS' }).status, 1);
  assert.equal(check({ ...GOOD, EXPO_UPDATE_URL: 'https://updates.example/x' }).status, 1);
  assert.equal(check({ ENABLED: true }).status, 1);
});
