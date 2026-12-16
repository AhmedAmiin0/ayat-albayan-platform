import { STRIPE_APP_PACKAGE, STRIPE_TEST_APP_PACKAGE } from '@ab/shared';
import type { ExpoConfig } from 'expo/config';
import app from '../app.json';
import eas from '../eas.json';
import appConfig from '../app.config';

// docs/30: EXPO_PUBLIC_FEATURE_STRIPE is inlined at bundle time, so a
// profile that sets it ships the Stripe UI (still gated by GET /stripe/feature): the normal APK (`preview`) and
// `stripe-test`. Only `stripe-test`'s APP_VARIANT makes a separate app (own package, own name) installable beside
// the normal one, on its own update channel.

type Profile = {
  channel?: string;
  autoIncrement?: boolean;
  environment?: string;
  distribution?: string;
  env?: Record<string, string>;
  android?: { buildType?: string };
};
const profiles: Record<string, Profile> = eas.build;

const configFor = (variant: string | undefined): ExpoConfig => {
  const before = process.env.APP_VARIANT;
  if (variant === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = variant;
  try {
    // app.json read as Expo reads it (its JSON strings are wider than ExpoConfig's unions).
    const config = JSON.parse(JSON.stringify(app.expo)) as ExpoConfig;
    const context = { projectRoot: '.', staticConfigPath: null, packageJsonPath: null, config };
    return appConfig(context);
  } finally {
    if (before === undefined) delete process.env.APP_VARIANT;
    else process.env.APP_VARIANT = before;
  }
};

test.each(['development', 'preview', 'production'])(
  'the %s profile never builds the test variant nor uses its channel',
  (name) => {
    const profile = profiles[name];
    expect(profile).toBeDefined();
    expect(profile?.env?.APP_VARIANT).not.toBe('stripetest');
    expect(profile?.channel).not.toBe('stripe-test');
  },
);

test('the normal APK (preview) and its Play bundle (production) have the Stripe UI flag; development does not', () => {
  expect(profiles.preview?.env).toEqual({
    EXPO_PUBLIC_FEATURE_STRIPE: '1',
    ORG_GRADLE_PROJECT_reactNativeArchitectures: 'arm64-v8a',
  });
  expect(profiles.preview?.channel).toBe('preview');
  expect(profiles.development?.env?.EXPO_PUBLIC_FEATURE_STRIPE).toBeUndefined();
  expect(profiles.production?.env?.EXPO_PUBLIC_FEATURE_STRIPE).toBe('1');
  expect(profiles.production?.channel).toBe('preview');
});

test('the stripe-test profile: the flag and its variant; an internal APK on its own channel, preview environment', () => {
  expect(profiles['stripe-test']).toEqual({
    distribution: 'internal',
    channel: 'stripe-test',
    autoIncrement: true,
    android: { buildType: 'apk' },
    environment: 'preview',
    env: {
      EXPO_PUBLIC_FEATURE_STRIPE: '1',
      APP_VARIANT: 'stripetest',
      ORG_GRADLE_PROJECT_reactNativeArchitectures: 'arm64-v8a',
    },
    node: eas.build.preview.node,
    pnpm: eas.build.preview.pnpm,
  });
  const flagged = Object.entries(profiles).filter(
    ([, p]) => p.env?.EXPO_PUBLIC_FEATURE_STRIPE !== undefined,
  );
  expect(flagged.map(([name]) => name)).toEqual(['preview', 'stripe-test', 'production']);
});

test('preview and stripe-test builds get their own Android versionCode', () => {
  expect(profiles.preview?.autoIncrement).toBe(true);
  expect(profiles['stripe-test']?.autoIncrement).toBe(true);
  expect(eas.cli.appVersionSource).toBe('remote');
});

test('APP_VARIANT=stripetest: .stripetest ids, the test name, no share target; nothing else', () => {
  const normal = configFor(undefined);
  const test = configFor('stripetest');
  expect(test.android?.package).toBe(`${app.expo.android.package}.stripetest`);
  expect(test.ios?.bundleIdentifier).toBe(`${app.expo.ios.bundleIdentifier}.stripetest`);
  expect(test.name).toBe('Ayat – Stripe test');
  // The API's pay page names this package to bring the payer back into the test app (pay-return.ts).
  expect(test.android?.package).toBe(STRIPE_TEST_APP_PACKAGE);
  // docs/38: expo-sharing is off in the test app (app-config.share.test.ts): one share target.
  const { name, android, ios, plugins } = normal;
  const same = { name, android, ios, plugins };
  expect({ ...test, ...same }).toEqual(normal);
});

test('the default config is app.json’s (plus the FCM file)', () => {
  const normal = configFor(undefined);
  expect(normal.name).toBe(app.expo.name);
  expect(normal.android?.package).toBe(app.expo.android.package);
  expect(normal.ios?.bundleIdentifier).toBe(app.expo.ios.bundleIdentifier);
  expect(configFor('preview').android?.package).toBe(app.expo.android.package);
  // FEATURE_STRIPE=live: the API's pay page names this package (back into the normal app).
  expect(normal.android?.package).toBe(STRIPE_APP_PACKAGE);
});

const FCM_FILE = (): string => process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';

test('the normal config is exactly app.json plus the Firebase file (the stripe-test variant changed nothing)', () => {
  const expected = {
    ...app.expo,
    android: { ...app.expo.android, googleServicesFile: FCM_FILE() },
  };
  expect(configFor(undefined)).toStrictEqual(expected);
  expect(configFor('preview')).toStrictEqual(expected);
  expect(JSON.stringify(configFor(undefined))).toBe(JSON.stringify(expected));
});

test('the stripe-test variant has no googleServicesFile (no FCM push); the rest of android is the normal one', () => {
  const normal = configFor(undefined);
  const android = configFor('stripetest').android ?? {};
  expect('googleServicesFile' in android).toBe(false);
  expect(normal.android?.googleServicesFile).toBe(FCM_FILE());
  const { googleServicesFile, intentFilters, ...rest } = normal.android ?? {};
  expect(googleServicesFile).toBeDefined();
  expect(intentFilters).toBeDefined();
  expect(android).toStrictEqual({ ...rest, package: `${app.expo.android.package}.stripetest` });
});

test('the stripe-test variant claims no app links: assetlinks.json does not name its package', () => {
  expect(configFor(undefined).android?.intentFilters).toEqual(app.expo.android.intentFilters);
  expect('intentFilters' in (configFor('stripetest').android ?? {})).toBe(false);
});
