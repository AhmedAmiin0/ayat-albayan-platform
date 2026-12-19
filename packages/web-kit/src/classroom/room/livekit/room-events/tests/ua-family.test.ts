import { describe, expect, it } from 'vitest';
import { isInAppBrowser, uaFamily } from '@ab/web-kit/classroom/room/livekit/room-events/ua-family';

const ANDROID = 'Mozilla/5.0 (Linux; Android 12; SM-A125F';
const ENGINE = 'AppleWebKit/537.36 (KHTML, like Gecko)';
const WEBVIEW = `${ANDROID}; wv) ${ENGINE} Version/4.0 Chrome/131.0 Mobile Safari/537.36`;
const CHROME = `${ANDROID}) ${ENGINE} Chrome/131.0 Mobile Safari/537.36`;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15';

describe('uaFamily', () => {
  it.each([
    ['whatsapp', `${WEBVIEW} WhatsApp/2.24.1 WA4A/2.24.1`],
    ['whatsapp', `${WEBVIEW} WA4A/2.24.1`],
    ['facebook', `${WEBVIEW} [FB_IAB/FB4A;FBAV/450.0;]`],
    ['facebook', `${IPHONE} (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0]`],
    ['instagram', `${WEBVIEW} Instagram 330.0 Android`],
    ['webview', WEBVIEW],
    ['edge', `${CHROME} EdgA/131.0 Edg/131.0`],
    ['firefox', 'Mozilla/5.0 (Android 12; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'],
    ['chrome', CHROME],
    ['chrome', `${IPHONE} (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1`],
    ['safari', `${IPHONE} (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1`],
    ['other', 'curl/8.4.0'],
    ['other', ''],
  ])('%s: %s', (family, ua) => {
    expect(uaFamily(ua)).toBe(family);
  });
});

describe('isInAppBrowser', () => {
  it('is true for a chat or social app browser and a bare Android WebView', () => {
    expect(isInAppBrowser(`${WEBVIEW} WA4A/2.24.1`)).toBe(true);
    expect(isInAppBrowser(`${IPHONE} [FBAN/FBIOS;FBAV/450.0]`)).toBe(true);
    expect(isInAppBrowser(WEBVIEW)).toBe(true);
  });

  it('is false for Chrome, Safari and anything unknown', () => {
    expect(isInAppBrowser(CHROME)).toBe(false);
    expect(isInAppBrowser(`${IPHONE} Version/17.5 Mobile/15E148 Safari/604.1`)).toBe(false);
    expect(isInAppBrowser('')).toBe(false);
  });
});
