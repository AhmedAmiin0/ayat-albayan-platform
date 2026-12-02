// The part of eas.json that decides the native build an OTA targets.
import { easOf } from './native-text.mjs';

// eas.json profiles that never build the preview APK (docs/30 Stripe test app, docs/50 family-*,
// production = the Play bundle): editing one needs no new preview APK, the rest of eas.json does.
// For a side profile's own OTA it is the reverse: only that profile (and non-build parts) decide.
export const SIDE_PROFILES = ['stripe-test', 'family-preview', 'family-production', 'production'];

// A profile's EXPO_PUBLIC_* env is inlined into the JS bundle, never the binary: an OTA brings
// its own value (mobile.yml's EAS update step), so changing one needs no APK (docs/30).
const nativeEnv = (env) =>
  Object.fromEntries(Object.entries(env ?? {}).filter(([k]) => !k.startsWith('EXPO_PUBLIC_')));

function nativeBuild(build, profile) {
  const side = SIDE_PROFILES.includes(profile);
  const counts = (p) => (side ? p === profile : !SIDE_PROFILES.includes(p));
  const kept = Object.entries(build).filter(([p]) => counts(p));
  // autoIncrement only bumps the store versionCode; the runtime version is the app version.
  const core = (v) => ({ ...v, env: nativeEnv(v.env), autoIncrement: undefined });
  return Object.fromEntries(kept.map(([p, v]) => [p, core(v)]));
}

/** eas.json as the native build sees it for `profile`; unparsable text compares as itself. */
export function easCore(text, profile) {
  try {
    const eas = easOf(text);
    return JSON.stringify(eas.build ? { ...eas, build: nativeBuild(eas.build, profile) } : eas);
  } catch {
    return `unparsed:${text}`;
  }
}

/** The APP_VARIANT an eas.json profile builds with (undefined = the normal app). */
export function variantOf(easText, profile) {
  try {
    const v = easOf(easText).build?.[profile]?.env?.APP_VARIANT;
    return typeof v === 'string' ? v : undefined;
  } catch {
    return undefined;
  }
}
