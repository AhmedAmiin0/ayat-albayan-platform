import type { UaFamily } from '@ab/schedule';

// In order: an app's in-app browser names itself before the engine it runs on, and Edge and
// Chrome on iOS carry Safari's word too.
const FAMILIES: readonly (readonly [UaFamily, RegExp])[] = [
  ['whatsapp', /WhatsApp|WA4A/],
  ['facebook', /FBAN|FBAV|FB_IAB/],
  ['instagram', /Instagram/],
  ['webview', /; wv\)/],
  ['edge', /Edg(A|iOS)?\//],
  ['firefox', /Firefox\/|FxiOS/],
  ['chrome', /Chrome\/|CriOS/],
  ['safari', /Safari\//],
];

/** The browser family of a user agent. */
export const uaFamily = (ua: string): UaFamily =>
  FAMILIES.find(([, pattern]) => pattern.test(ua))?.[0] ?? 'other';

const IN_APP: ReadonlySet<UaFamily> = new Set(['whatsapp', 'facebook', 'instagram', 'webview']);

/**
 * A chat or social app's own browser, mostly an Android WebView: its audio stays paused until a
 * tap, and it may reload the page when the app goes to the background.
 */
export const isInAppBrowser = (ua: string): boolean => IN_APP.has(uaFamily(ua));
