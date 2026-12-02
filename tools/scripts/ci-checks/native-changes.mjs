// Did anything that needs a NEW native build change since the last build? (mobile.yml OTA guard)
// An OTA only swaps JavaScript; a native dependency, plugin or app.json native field needs an APK.
// Usage: node tools/scripts/ci-checks/native-changes.mjs <lastBuildCommit> [easProfile]; exit 1 =
// native change. easProfile (default preview) is the build the OTA targets: a side profile
// (stripe-test) compares ITS app. APP_DIR is the Expo app (default staff-mobile, or family-mobile).
import { fileURLToPath } from 'node:url';
import { configOut } from './native/config-out.mjs';
import { easCore, variantOf } from './native/eas-core.mjs';
import { jsOnly } from './native/js-only.mjs';
import { expoOf, packageOf } from './native/native-text.mjs';
import { removedDependencies, removedInfo } from './native/removed.mjs';
import { changedFiles, readAt } from './native/renames.mjs';

export { configOut } from './native/config-out.mjs';
export { SIDE_PROFILES, variantOf } from './native/eas-core.mjs';

const MOBILE = /^apps\/[a-z][a-z-]*$/.exec(process.env.APP_DIR ?? '')?.[0] ?? 'apps/staff-mobile';
// runtimeVersion.policy is appVersion, so `version` decides which builds an update reaches.
const NATIVE_KEYS = [
  'version',
  'sdkVersion',
  'plugins',
  'android',
  'ios',
  'scheme',
  'newArchEnabled',
  'jsEngine',
  'runtimeVersion',
  'owner',
  'slug',
  'name',
  'icon',
  'splash',
  'orientation',
  'userInterfaceStyle',
  'notification',
  'androidStatusBar',
  'updates',
];
// Top-level assets (app.json icon, adaptive icon, splash) are bundled into the binary. Images in
// assets/<folder>/ are imported from JS and ship in the OTA bundle; family-mobile uses staff's.
const ASSETS = [...new Set([`${MOBILE}/assets`, 'apps/staff-mobile/assets'])];
const NATIVE_PATHS = [...ASSETS, `${MOBILE}/eas.json`, `${MOBILE}/plugins`, 'patches'];
const isNativeAsset = (f) => new RegExp(`^(${MOBILE}|apps/staff-mobile)/assets/[^/]+$`).test(f);
// docs/38: config plugins write native code at prebuild, pnpm patches native sources (not tests).
const isNativeSource = (f) =>
  new RegExp(`^(${MOBILE}/plugins|patches)/`).test(f) && !/(\.test\.|__snapshots__)/.test(f);
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const isText = (v) => typeof v === 'string';

function appChanges(before, after) {
  const [a, b] = [expoOf(before.appJson), expoOf(after.appJson)];
  return NATIVE_KEYS.filter((k) => !same(a[k], b[k])).map((k) => `app.json: expo.${k}`);
}

// configOut: the target app's evaluated config (configOut below); unknown on either side → the
// text decides.
function configChanges(before, after) {
  const evaluated = isText(before.configOut) && isText(after.configOut);
  const configSame =
    before.appConfig === after.appConfig || (evaluated && before.configOut === after.configOut);
  return configSame ? [] : ['app.config.ts changed (dynamic config)'];
}

function dependencyChanges(before, after) {
  const [pa, pb] = [packageOf(before.pkg), packageOf(after.pkg)];
  const [da, db] = [pa.dependencies, pb.dependencies];
  const gone = new Set(removedDependencies(before, after));
  const changed = (name) =>
    da[name] !== db[name] && !gone.has(name) && !jsOnly(name, db[name] ?? da[name]);
  const names = [...new Set([...Object.keys(da), ...Object.keys(db)])].filter(changed);
  const lines = names.map(
    (n) => `dependency ${n}: ${da[n] ?? '(none)'} -> ${db[n] ?? '(removed)'}`,
  );
  // package.json "expo": autolinking (buildFromSource: a module compiled from its patched source).
  return same(pa.expo, pb.expo) ? lines : [...lines, 'package.json: expo (autolinking)'];
}

function easChanged(before, after, { files, profile }) {
  const known = isText(before.eas) && isText(after.eas);
  if (!known) return files.includes(`${MOBILE}/eas.json`);
  return easCore(before.eas, profile) !== easCore(after.eas, profile);
}

/** files: changed since the build; profile: the eas.json profile the OTA targets. */
export function nativeChanges(before, after, { files = [], profile = 'preview' } = {}) {
  const sources = files.filter((f) => isNativeAsset(f) || isNativeSource(f));
  const eas = easChanged(before, after, { files, profile }) ? [`${MOBILE}/eas.json changed`] : [];
  return [
    ...appChanges(before, after),
    ...configChanges(before, after),
    ...dependencyChanges(before, after),
    ...sources.map((f) => `${f} changed`),
    ...eas,
  ];
}

// A build from before the folder move is read at its old paths, by content (native/renames.mjs).
const show = (ref, file) => readAt(ref, MOBILE, file);
const changedSince = (ref) => changedFiles(ref, NATIVE_PATHS);
const snapshot = (ref) => ({
  appJson: show(ref, 'app.json'),
  appConfig: show(ref, 'app.config.ts'),
  pkg: show(ref, 'package.json'),
  eas: show(ref, 'eas.json'),
});

/** The CLI arguments, or the error that stops the run (exit 2). */
function argsOf([last = '', profile = 'preview']) {
  if (!/^[0-9a-f]{7,40}$/.test(last)) return { error: 'need the last build commit' };
  if (!/^[a-z][a-z-]*$/.test(profile)) return { error: `bad eas profile ${profile}` };
  return { last, profile };
}

/** Both sides' evaluated app.config.ts, when its text changed. */
async function evaluateConfigs(before, after, profile) {
  if (before.appConfig === after.appConfig) return;
  const variant = variantOf(after.eas, profile);
  before.configOut = await configOut(before.appConfig, after.appJson, variant);
  after.configOut = await configOut(after.appConfig, after.appJson, variant);
}

async function main() {
  const { last, profile, error } = argsOf(process.argv.slice(2));
  if (error) {
    console.error(`::error::${error}`);
    process.exit(2);
  }
  const [before, after] = [snapshot(last), snapshot('HEAD')];
  await evaluateConfigs(before, after, profile);
  const found = nativeChanges(before, after, { files: changedSince(last), profile });
  removedInfo(before, after).forEach((line) => console.log(line));
  for (const f of found) console.log(`native change since ${last.slice(0, 7)}: ${f}`);
  if (!found.length) console.log(`no native change (${profile}): an OTA update is enough`);
  process.exit(found.length ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
