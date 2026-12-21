import type { RequestScreenLock } from './screen-awake.types';

/**
 * The Screen Wake Lock API, asked directly: an Android WebView (WhatsApp's in-app browser) reports
 * the permission as denied yet grants request(). Inside then(), a browser without the API rejects
 * like a refusal instead of throwing.
 */
export const requestScreenLock: RequestScreenLock = () =>
  Promise.resolve().then(() => navigator.wakeLock.request('screen'));
