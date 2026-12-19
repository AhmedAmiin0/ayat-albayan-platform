import type { AndroidConfig } from 'expo/config-plugins';

import { addLessonCall } from '../app.plugin';

type Manifest = AndroidConfig.Manifest.AndroidManifest;
type Application = AndroidConfig.Manifest.ManifestApplication;

const PKG = 'com.ayatalbayan.family';
const NATIVE = 'com.ayatalbayan.lessoncall';
const ACTIVITY = `${NATIVE}.LessonCallActivity`;
const RECEIVER = `${NATIVE}.LessonCallDeclineReceiver`;
const FULL_SCREEN = 'android.permission.USE_FULL_SCREEN_INTENT';
const removed = (name: string) => ({ $: { 'android:name': name, 'tools:node': 'remove' } });

// The parsed shape of the Expo SDK 57 template's AndroidManifest.xml after blockedPermissions.
const manifest = (): Manifest => ({
  manifest: {
    $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
    queries: [],
    'uses-permission': [
      { $: { 'android:name': 'android.permission.INTERNET' } },
      removed('android.permission.SYSTEM_ALERT_WINDOW'),
      removed('android.permission.FOREGROUND_SERVICE'),
    ],
    application: [
      {
        $: { 'android:name': '.MainApplication', 'android:allowBackup': 'false' },
        activity: [{ $: { 'android:name': '.MainActivity', 'android:exported': 'true' } }],
      },
    ],
  },
});

function appOf(m: Manifest): Application {
  const app = (m.manifest.application ?? []).at(0);
  if (!app) throw new Error('no <application>');
  return app;
}

const permissions = (m: Manifest) => m.manifest['uses-permission'] ?? [];
const activity = (m: Manifest) => appOf(m).activity?.find((a) => a.$['android:name'] === ACTIVITY);

test('asks for full-screen intents', () => {
  const names = permissions(addLessonCall(manifest(), PKG)).map((p) => p.$['android:name']);
  expect(names).toContain(FULL_SCREEN);
});

test('adds the call activity: over the lock screen, out of recents, in its own task', () => {
  expect(activity(addLessonCall(manifest(), PKG))?.$).toEqual({
    'android:name': ACTIVITY,
    'android:exported': 'false',
    'android:showWhenLocked': 'true',
    'android:turnScreenOn': 'true',
    'android:excludeFromRecents': 'true',
    'android:taskAffinity': `${PKG}.lessoncall`,
    'android:launchMode': 'singleTask',
    'android:theme': '@style/AppTheme',
    'android:screenOrientation': 'portrait',
  });
});

test('adds the decline receiver, not exported', () => {
  const receivers = appOf(addLessonCall(manifest(), PKG)).receiver ?? [];
  expect(receivers).toEqual([{ $: { 'android:name': RECEIVER, 'android:exported': 'false' } }]);
});

test('keeps the main activity and the blocked permissions (no foreground service, no overlay)', () => {
  const out = addLessonCall(manifest(), PKG);
  expect(appOf(out).activity?.[0]).toEqual(appOf(manifest()).activity?.[0]);
  expect(permissions(out)).toEqual(expect.arrayContaining(permissions(manifest())));
  const kept = permissions(out).filter((p) => p.$['tools:node'] === 'remove');
  expect(kept.map((p) => p.$['android:name'])).toEqual([
    'android.permission.SYSTEM_ALERT_WINDOW',
    'android.permission.FOREGROUND_SERVICE',
  ]);
  expect(appOf(out).service).toBeUndefined();
});

test('is idempotent and does not mutate its input', () => {
  const before = manifest();
  const once = addLessonCall(before, PKG);
  expect(addLessonCall(once, PKG)).toEqual(once);
  expect(before).toEqual(manifest());
});

test('fails the build loudly without an <application>', () => {
  const bare: Manifest = { manifest: { $: { 'xmlns:android': 'x' }, queries: [] } };
  expect(() => addLessonCall(bare, PKG)).toThrow(/application/);
});
