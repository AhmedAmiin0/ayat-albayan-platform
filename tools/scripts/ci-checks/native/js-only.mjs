// Pure-JS packages (no native code, no config plugin): a version change ships by OTA. Google fonts
// are .ttf files loaded at runtime by expo-font's useFonts, not embedded by its plugin.
// @shopify/flash-list v2 is a JS-only recycler on the New Architecture: its package ships dist/*.js
// and src/*.ts, no android/, ios/, podspec or config plugin (checked on 2.0.2, the SDK 57 version).
// Only major 2 counts: 1.x shipped a native AutoLayoutView, and a later major may add native code
// again. zod (docs/36 g5): plain JS, no android/, ios/ or config plugin (checked on 4.6.5).
const JS_ONLY_DEPS = [/^@expo-google-fonts\//, /^@tanstack\//, /^@supabase\/supabase-js$/, /^zod$/];
const JS_ONLY_AT = new Map([['@shopify/flash-list', /^\D*2\./]]);

const byName = (name) => JS_ONLY_DEPS.some((r) => r.test(name));

/** Whether a dependency at `version` ships no native code (workspace packages never do). */
export const jsOnly = (name, version) =>
  String(version).startsWith('workspace:') ||
  (JS_ONLY_AT.get(name)?.test(String(version)) ?? byName(name));
