import { describe, expect, it } from 'vitest';
import { chromeIntentUrl } from '@ab/web-kit/classroom/flow/InAppNotice/chrome-intent';

const ANDROID_WA =
  'Mozilla/5.0 (Linux; Android 14; SM-A546E; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.25.78';
const IOS_FB =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/470.0]';
const HREF = 'https://app.ayatalbayan.com/meeting/0b9f3c2e?from=wa';

describe('chromeIntentUrl', () => {
  it('on Android, opens the same page in Chrome and falls back to it', () => {
    expect(chromeIntentUrl(ANDROID_WA, HREF)).toBe(
      'intent://app.ayatalbayan.com/meeting/0b9f3c2e?from=wa#Intent;scheme=https;package=com.android.chrome;' +
        `S.browser_fallback_url=${encodeURIComponent(HREF)};end`,
    );
  });

  it('keeps the scheme of the page (a local http page stays http)', () => {
    expect(chromeIntentUrl(ANDROID_WA, 'http://localhost:5173/classroom/x')).toContain(
      'intent://localhost:5173/classroom/x#Intent;scheme=http;',
    );
  });

  it('is null off Android: iOS cannot hand a page to another browser', () => {
    expect(chromeIntentUrl(IOS_FB, HREF)).toBeNull();
  });
});
