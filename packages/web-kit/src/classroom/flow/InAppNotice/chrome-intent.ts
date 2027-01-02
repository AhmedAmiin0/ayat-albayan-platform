/**
 * An Android intent that opens `href` in Chrome, falling back to the same page without Chrome;
 * null off Android, where a page cannot hand itself to another browser.
 */
export function chromeIntentUrl(ua: string, href: string): string | null {
  if (!ua.includes('Android')) return null;
  const url = new URL(href);
  const scheme = url.protocol.slice(0, -1);
  const fallback = encodeURIComponent(href);
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
}

/** Opens the intent once the room is left: the in-app browser keeps this page alive behind it. */
export function handToChrome(intent: string, onLeave?: () => void): void {
  onLeave?.();
  window.location.assign(intent);
}
