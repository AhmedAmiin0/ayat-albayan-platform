import type { AndroidConfig } from 'expo/config-plugins';

import { addLessonCall } from '../app.plugin';

type Manifest = AndroidConfig.Manifest.AndroidManifest;

const PKG = 'com.ayatalbayan.family';
const SECURE = 'com.ayatalbayan.lessoncall.SECURE_WINDOWS';
const UPDATES = 'expo.modules.updates.ENABLED';

const manifest = (): Manifest => ({
  manifest: {
    $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
    queries: [],
    application: [
      {
        $: { 'android:name': '.MainApplication' },
        activity: [{ $: { 'android:name': '.MainActivity', 'android:exported': 'true' } }],
        'meta-data': [{ $: { 'android:name': UPDATES, 'android:value': 'true' } }],
      },
    ],
  },
});

const metaOf = (m: Manifest) => m.manifest.application?.at(0)?.['meta-data'] ?? [];
const secureOf = (m: Manifest) => metaOf(m).filter((d) => d.$['android:name'] === SECURE);

test('secure windows on: one meta-data switch, the other meta-data kept', () => {
  const out = addLessonCall(manifest(), PKG, { secureWindows: true });
  expect(secureOf(out)).toEqual([{ $: { 'android:name': SECURE, 'android:value': 'true' } }]);
  expect(metaOf(out)).toEqual(expect.arrayContaining(metaOf(manifest())));
});

test('no option (the staff app): no switch, so its windows stay recordable', () => {
  expect(secureOf(addLessonCall(manifest(), PKG))).toEqual([]);
  expect(secureOf(addLessonCall(manifest(), PKG, { secureWindows: false }))).toEqual([]);
});

test('turning the option off removes a switch an earlier run wrote', () => {
  const on = addLessonCall(manifest(), PKG, { secureWindows: true });
  expect(secureOf(addLessonCall(on, PKG, { secureWindows: false }))).toEqual([]);
});

test('twice gives the same manifest, and the input is not changed', () => {
  const before = manifest();
  const once = addLessonCall(before, PKG, { secureWindows: true });
  expect(addLessonCall(once, PKG, { secureWindows: true })).toEqual(once);
  expect(before).toEqual(manifest());
});
