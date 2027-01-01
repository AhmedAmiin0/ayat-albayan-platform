import { type AndroidConfig, type ConfigPlugin, withAndroidManifest } from 'expo/config-plugins';
import { z } from 'zod';

// Expo config plugin of the lesson call module (docs/79 §5, native: needs a new APK). The call
// shows over the lock screen from a CallStyle notification's full-screen intent: the permission,
// the activity that draws it and the receiver of its decline button. No foreground service and no
// overlay: the apps' blockedPermissions stay as they are. `secureWindows` (family app only) adds
// the meta-data SecureWindows.kt reads: every window of the app is FLAG_SECURE from its first
// frame.

type Manifest = AndroidConfig.Manifest.AndroidManifest;
type Application = AndroidConfig.Manifest.ManifestApplication;
type Permission = NonNullable<Manifest['manifest']['uses-permission']>[number];
type MetaData = NonNullable<Application['meta-data']>[number];
interface Named {
  $: { 'android:name': string };
}

const NATIVE = 'com.ayatalbayan.lessoncall';
const ACTIVITY = `${NATIVE}.LessonCallActivity`;
const RECEIVER = `${NATIVE}.LessonCallDeclineReceiver`;
const FULL_SCREEN = 'android.permission.USE_FULL_SCREEN_INTENT';
const SECURE_WINDOWS = `${NATIVE}.SECURE_WINDOWS`;

const optionsShape = z.object({ secureWindows: z.boolean().default(false) }).default({
  secureWindows: false,
});
type Options = z.input<typeof optionsShape>;

const others = <T extends Named>(list: T[] | undefined, name: string): T[] =>
  (list ?? []).filter((item) => item.$['android:name'] !== name);

/** Its own task: answering never brings the app's other screens over the lock screen. */
const callActivity = (pkg: string) => ({
  $: {
    'android:name': ACTIVITY,
    'android:exported': 'false' as const,
    'android:showWhenLocked': 'true',
    'android:turnScreenOn': 'true',
    'android:excludeFromRecents': 'true',
    'android:taskAffinity': `${pkg}.lessoncall`,
    'android:launchMode': 'singleTask',
    'android:theme': '@style/AppTheme',
    'android:screenOrientation': 'portrait',
  },
});

const declineReceiver = { $: { 'android:name': RECEIVER, 'android:exported': 'false' as const } };
const secureSwitch: MetaData = { $: { 'android:name': SECURE_WINDOWS, 'android:value': 'true' } };

function withCall(app: Application, pkg: string, secure: boolean): Application {
  const meta = others(app['meta-data'], SECURE_WINDOWS);
  return {
    ...app,
    activity: [...others(app.activity, ACTIVITY), callActivity(pkg)],
    receiver: [...others(app.receiver, RECEIVER), declineReceiver],
    'meta-data': secure ? [...meta, secureSwitch] : meta,
  };
}

/** The manifest with the full-screen permission, the call activity and the decline receiver. */
export function addLessonCall(manifest: Manifest, pkg: string, options?: Options): Manifest {
  const apps = manifest.manifest.application ?? [];
  const app = apps.at(0);
  if (!app) throw new Error('lesson-call: the manifest has no <application>');
  const { secureWindows } = optionsShape.parse(options);
  const permission: Permission = { $: { 'android:name': FULL_SCREEN } };
  const permissions = [...others(manifest.manifest['uses-permission'], FULL_SCREEN), permission];
  const application = [withCall(app, pkg, secureWindows), ...apps.slice(1)];
  return {
    ...manifest,
    manifest: { ...manifest.manifest, 'uses-permission': permissions, application },
  };
}

function packageOf(android: { package?: string } | undefined): string {
  if (!android?.package) throw new Error('lesson-call: app.json has no android.package');
  return android.package;
}

/** The plugin. One self-contained file: Expo compiles a .ts plugin, not the modules it imports. */
const withLessonCall: ConfigPlugin<Options | undefined> = (config, options) =>
  withAndroidManifest(config, (cfg) => {
    cfg.modResults = addLessonCall(cfg.modResults, packageOf(cfg.android), options);
    return cfg;
  });

export default withLessonCall;
