// eas.json autoIncrement gives each preview build its own Android versionCode. It changes the store
// number only (the runtime version is the app version): no reason for a new APK before an OTA.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nativeChanges } from './native-changes.mjs';

const app = JSON.stringify({ expo: { version: '0.8.0', plugins: [] } });
const eas = (preview) =>
  JSON.stringify({ build: { preview, production: { channel: 'production' } } });
const snap = (preview) => ({ appJson: app, appConfig: 'x', pkg: '{}', eas: eas(preview) });
const files = ['apps/staff-mobile/eas.json'];
const PLAIN = { channel: 'preview' };

test('adding autoIncrement to a normal profile is not a native change', () => {
  assert.deepEqual(
    nativeChanges(snap(PLAIN), snap({ ...PLAIN, autoIncrement: true }), { files }),
    [],
  );
});

test('editing the production profile (a Google Play bundle) is not native for the preview APK', () => {
  const bundle = { channel: 'preview', android: { buildType: 'app-bundle' } };
  const store = JSON.stringify({ build: { preview: PLAIN, production: bundle } });
  assert.deepEqual(nativeChanges(snap(PLAIN), { ...snap(PLAIN), eas: store }, { files }), []);
});

test('removing autoIncrement is not a native change either', () => {
  assert.deepEqual(
    nativeChanges(snap({ ...PLAIN, autoIncrement: true }), snap(PLAIN), { files }),
    [],
  );
});

test('autoIncrement next to another change in the same profile still counts', () => {
  const after = snap({ channel: 'next', autoIncrement: true });
  assert.deepEqual(nativeChanges(snap(PLAIN), after, { files }), [
    'apps/staff-mobile/eas.json changed',
  ]);
});

test('the stripe-test profile gets the same treatment for its own OTA', () => {
  const stripe = (extra) => ({
    appJson: app,
    appConfig: 'x',
    pkg: '{}',
    eas: JSON.stringify({ build: { 'stripe-test': { channel: 'stripe-test', ...extra } } }),
  });
  const found = nativeChanges(stripe({}), stripe({ autoIncrement: true }), {
    files,
    profile: 'stripe-test',
  });
  assert.deepEqual(found, []);
});
