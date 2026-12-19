const ANDROID = /Android/;

/**
 * An Android intent that opens `href` in Chrome, falling back to the same page without Chrome;
 * null off Android, where a page cannot hand itself to another browser.
 */
export function chromeIntentUrl(ua: string, href: string): string | null {
  if (!ANDROID.test(ua)) return null;
  const url = new URL(href);
  const scheme = url.protocol.slice(0, -1);
  const fallback = encodeURIComponent(href);
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
}
