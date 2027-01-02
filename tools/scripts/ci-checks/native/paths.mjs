// Which files end up in the installed app and not in the JavaScript bundle (docs/38).

/** The app folder APP_DIR names; every staff run leaves it unset. */
export const appDir = (value) =>
  /^apps\/[a-z][a-z-]*$/.exec(value ?? '')?.[0] ?? 'apps/staff-mobile';

// The kit's Kotlin modules and config plugins are built into both apps.
const KIT = ['packages/mobile-kit/modules', 'packages/mobile-kit/plugins'];
const NOT_BUILT = /(\.test\.|__snapshots__)/;

/**
 * `watched`: the folders and files git compares. `isNative`: a change of this file needs an APK.
 * Images in assets/<folder>/ (tabs, brand) are imported from JS and travel inside the OTA bundle;
 * only the top-level ones (icon, splash) are bundled into the binary. family-mobile's app.json
 * uses staff-mobile's.
 */
export function nativePaths(app) {
  const assets = [...new Set([`${app}/assets`, 'apps/staff-mobile/assets'])];
  // Config plugins write native code at prebuild, pnpm patches native sources.
  const sources = [`${app}/plugins`, 'patches', ...KIT];
  const isAsset = (file) => assets.some((dir) => file.replace(/\/[^/]+$/, '') === dir);
  const isSource = (file) =>
    sources.some((dir) => file.startsWith(`${dir}/`)) && !NOT_BUILT.test(file);
  return {
    watched: [...assets, `${app}/eas.json`, ...sources],
    isNative: (file) => isAsset(file) || isSource(file),
  };
}
