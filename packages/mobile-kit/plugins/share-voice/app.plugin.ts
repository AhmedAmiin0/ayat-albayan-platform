import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import {
  type AndroidConfig,
  type ConfigPlugin,
  withAndroidManifest,
  withDangerousMod,
} from 'expo/config-plugins';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { z } from 'zod';

// Expo config plugin of both apps (native: needs a new store build). While the phone's screen is
// shared the user is in another app, where Android 11+ silences the microphone unless a foreground
// service of the microphone type runs. The WebRTC library's share service also takes that type
// (patches/@livekit__react-native-webrtc@144.2.0.patch starts it so when RECORD_AUDIO is granted);
// never the camera type. Its notification gets a small icon and the shared bundles' text.

type Manifest = AndroidConfig.Manifest.AndroidManifest;
type Service = NonNullable<AndroidConfig.Manifest.ManifestApplication['service']>[number];

const SERVICE = 'com.oney.WebRTCModule.MediaProjectionService';
const MIC_SERVICE = 'android.permission.FOREGROUND_SERVICE_MICROPHONE';
const TOOLS = 'http://schemas.android.com/tools';

const shareService: Service = {
  $: {
    'android:name': SERVICE,
    'android:foregroundServiceType': 'mediaProjection|microphone',
    'tools:replace': 'android:foregroundServiceType',
  },
};

const notOne = (name: string) => (item: { $: { 'android:name': string } }) =>
  item.$['android:name'] !== name;

/** The manifest with the microphone service permission and the share service's two types. */
export function addShareVoice(manifest: Manifest): Manifest {
  const apps = manifest.manifest.application ?? [];
  const app = apps.at(0);
  if (!app) throw new Error('share-voice: the manifest has no <application>');
  const permissions = (manifest.manifest['uses-permission'] ?? []).filter(notOne(MIC_SERVICE));
  const service = [...(app.service ?? []).filter(notOne(SERVICE)), shareService];
  return {
    ...manifest,
    manifest: {
      ...manifest.manifest,
      $: { ...manifest.manifest.$, 'xmlns:tools': TOOLS },
      'uses-permission': [...permissions, { $: { 'android:name': MIC_SERVICE } }],
      application: [{ ...app, service }, ...apps.slice(1)],
    },
  };
}

const noticeShape = z.object({ channel: z.string(), title: z.string(), text: z.string() });
const bundleShape = z.object({
  classroom: z.object({ phoneShare: z.object({ notification: noticeShape }) }),
});

const ESCAPES: ReadonlyMap<string, string> = new Map([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
  ["'", String.raw`\'`],
  ['"', String.raw`\"`],
  ['\\', '\\\\'],
]);

/** Text as an Android string resource: XML entities, quotes escaped, a leading @ or ? literal. */
export const androidText = (text: string): string =>
  text.replace(/[&<>'"\\]/g, (char) => ESCAPES.get(char) ?? char).replace(/^([@?])/, '\\$1');

/** The library's own string names (MediaProjectionNotification.java); the app's values win. */
function stringsXml(bundle: unknown): string {
  const notice = bundleShape.parse(bundle).classroom.phoneShare.notification;
  const line = (name: string, text: string) =>
    `  <string name="${name}">${androidText(text)}</string>`;
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<resources>',
    line('media_projection_notification_title', notice.title),
    line('media_projection_notification_text', notice.text),
    line('ongoing_notification_channel_name', notice.channel),
    '</resources>',
    '',
  ].join('\n');
}

/** Material «screen share» glyph; a status-bar icon is drawn white on transparent. */
const ICON = [
  '<vector xmlns:android="http://schemas.android.com/apk/res/android"',
  '    android:width="24dp" android:height="24dp"',
  '    android:viewportWidth="24" android:viewportHeight="24">',
  '  <path android:fillColor="@android:color/white"',
  '      android:pathData="M20,18c1.1,0 1.99,-0.9 1.99,-2L22,6c0,-1.11 -0.9,-2 -2,-2L4,4c-1.11,0',
  '      -2,0.89 -2,2v10c0,1.1 0.89,2 2,2L0,18v2h24v-2h-4zM13,14.47L13,12.28c-2.78,0 -4.61,0.85',
  '      -6,2.72 0.56,-2.67 2.11,-5.33 6,-5.87L13,7l4,3.73 -4,3.74z" />',
  '</vector>',
  '',
].join('\n');

/** The files under android/app/src/main/res: Arabic by default (the apps are Arabic first). */
export function shareVoiceResources(): Record<string, string> {
  return {
    'values/share_voice.xml': stringsXml(ar),
    'values-en/share_voice.xml': stringsXml(en),
    'drawable/ic_notification.xml': ICON,
  };
}

async function writeResources(projectRoot: string): Promise<void> {
  const res = join(projectRoot, 'app', 'src', 'main', 'res');
  const entries = Object.entries(shareVoiceResources());
  await Promise.all(
    entries.map(async ([path, body]) => {
      await mkdir(dirname(join(res, path)), { recursive: true });
      await writeFile(join(res, path), body);
    }),
  );
}

/** The plugin. One self-contained file: Expo compiles a .ts plugin, not the modules it imports. */
const withShareVoice: ConfigPlugin = (config) => {
  const withManifest = withAndroidManifest(config, (cfg) => {
    cfg.modResults = addShareVoice(cfg.modResults);
    return cfg;
  });
  return withDangerousMod(withManifest, [
    'android',
    async (cfg) => {
      await writeResources(cfg.modRequest.platformProjectRoot);
      return cfg;
    },
  ]);
};

export default withShareVoice;
