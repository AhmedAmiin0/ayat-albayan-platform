import type { AndroidConfig } from 'expo/config-plugins';

import { addShareVoice } from '../app.plugin';

type Manifest = AndroidConfig.Manifest.AndroidManifest;

const SERVICE = 'com.oney.WebRTCModule.MediaProjectionService';
const MIC_SERVICE = 'android.permission.FOREGROUND_SERVICE_MICROPHONE';
const removed = (name: string) => ({ $: { 'android:name': name, 'tools:node': 'remove' } });

// The parsed Expo template manifest of both apps (blockedPermissions applied, share permissions).
const manifest = (): Manifest => ({
  manifest: {
    $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
    queries: [],
    'uses-permission': [
      { $: { 'android:name': 'android.permission.RECORD_AUDIO' } },
      { $: { 'android:name': 'android.permission.FOREGROUND_SERVICE' } },
      { $: { 'android:name': 'android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION' } },
      removed('android.permission.SYSTEM_ALERT_WINDOW'),
    ],
    application: [
      {
        $: { 'android:name': '.MainApplication' },
        activity: [{ $: { 'android:name': '.MainActivity', 'android:exported': 'true' } }],
      },
    ],
  },
});

const services = (m: Manifest) => m.manifest.application?.at(0)?.service ?? [];
const names = (m: Manifest) =>
  (m.manifest['uses-permission'] ?? []).map((p) => p.$['android:name']);

test('asks for the microphone foreground service permission once, keeping the others', () => {
  const out = addShareVoice(manifest());
  expect(names(out).filter((name) => name === MIC_SERVICE)).toHaveLength(1);
  expect(out.manifest['uses-permission']).toEqual(
    expect.arrayContaining(manifest().manifest['uses-permission'] ?? []),
  );
});

test('the share service of the WebRTC library is typed screen share and microphone, not camera', () => {
  expect(services(addShareVoice(manifest()))).toEqual([
    {
      $: {
        'android:name': SERVICE,
        'android:foregroundServiceType': 'mediaProjection|microphone',
        'tools:replace': 'android:foregroundServiceType',
      },
    },
  ]);
});

test('declares the tools namespace the replace needs', () => {
  const out = addShareVoice(manifest());
  expect(out.manifest.$['xmlns:tools']).toBe('http://schemas.android.com/tools');
});

test('no other service or activity is touched', () => {
  const start = manifest();
  const app = start.manifest.application?.at(0);
  if (!app) throw new Error('no <application>');
  app.service = [{ $: { 'android:name': '.Other' } }];
  const out = addShareVoice(start);
  expect(services(out)).toContainEqual({ $: { 'android:name': '.Other' } });
  expect(out.manifest.application?.at(0)?.activity).toEqual(app.activity);
});

test('twice gives the same manifest, and the input is not changed', () => {
  const before = manifest();
  const once = addShareVoice(before);
  expect(addShareVoice(once)).toEqual(once);
  expect(before).toEqual(manifest());
});

test('fails the build loudly without an <application>', () => {
  const bare: Manifest = { manifest: { $: { 'xmlns:android': 'x' }, queries: [] } };
  expect(() => addShareVoice(bare)).toThrow(/application/);
});
