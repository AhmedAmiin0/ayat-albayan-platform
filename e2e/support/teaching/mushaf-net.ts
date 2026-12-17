import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { MUSHAF_SET } from '@ab/shared/mushaf';
import type { Page } from '@playwright/test';

// Network side of the performance budgets: a throttled mobile link, the mushaf requests a page
// made, and the generated files as served from the staff app's public folder.

/**
 * Chrome DevTools' «Regular 4G» preset (Playwright has none of its own): 4 Mbit/s down,
 * 3 Mbit/s up, 20 ms latency. Applied with CDP Network.emulateNetworkConditions, so every
 * request of the page, the app bundle included, goes through it.
 */
const REGULAR_4G = {
  offline: false,
  latency: 20,
  downloadThroughput: (4 * 1024 * 1024) / 8,
  uploadThroughput: (3 * 1024 * 1024) / 8,
} as const;

/** Throttles `page` to REGULAR_4G (Chromium only) and turns its HTTP cache off: a cold start. */
export async function throttle4g(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', REGULAR_4G);
}

const SET_DIR = join(import.meta.dirname, '../../../apps/staff-web/public/mushaf', MUSHAF_SET);
const FONT_FILE = join(SET_DIR, 'amiri-quran.woff2');

/** The largest gzip size (bytes) of the generated page files, and how many there are. */
export function largestPageGz(): { bytes: number; files: number } {
  const files = existsSync(SET_DIR) ? readdirSync(SET_DIR).filter((f) => f.endsWith('.json')) : [];
  const sizes = files.map((f) => gzipSync(readFileSync(join(SET_DIR, f))).length);
  return { bytes: Math.max(0, ...sizes), files: files.length };
}

/** Bytes of the served font file (0 when missing). */
export const fontBytes = (): number => (existsSync(FONT_FILE) ? statSync(FONT_FILE).size : 0);

/** The set folder is a content hash (not the placeholder), so its files can be cached immutable. */
export const setIsHashed = (): boolean =>
  /^[0-9a-f]{10}$/.test(MUSHAF_SET) && !/^0+$/.test(MUSHAF_SET);

/** Requests the browser made for one mushaf file, and how many of them its HTTP cache answered. */
interface FileLoads {
  requests: number;
  fromCache: number;
}

const mushafPath = (url: string): string | null => {
  const path = new URL(url).pathname;
  return path.includes('/mushaf/') ? path : null;
};

/**
 * Watches `page` over CDP: every request Chromium starts for a mushaf file, and each one its
 * HTTP cache served (Network.requestServedFromCache, or a response marked fromDiskCache). A file
 * the app draws from its own memory makes no request at all, so its count does not move.
 */
export async function watchMushafLoads(page: Page): Promise<Map<string, FileLoads>> {
  const loads = new Map<string, FileLoads>();
  const pathOf = new Map<string, string>();
  const cached = (id: string) => {
    const at = loads.get(pathOf.get(id) ?? '');
    if (at) at.fromCache += 1;
    pathOf.delete(id);
  };
  const cdp = await page.context().newCDPSession(page);
  cdp.on('Network.requestWillBeSent', (e) => {
    const path = mushafPath(e.request.url);
    if (!path) return;
    pathOf.set(e.requestId, path);
    const at = loads.get(path) ?? { requests: 0, fromCache: 0 };
    loads.set(path, { ...at, requests: at.requests + 1 });
  });
  cdp.on('Network.requestServedFromCache', (e) => cached(e.requestId));
  cdp.on('Network.responseReceived', (e) => {
    if (e.response.fromDiskCache) cached(e.requestId);
  });
  await cdp.send('Network.enable');
  return loads;
}

/** Requests for `path` that went past the HTTP cache to the server. */
export const networkLoads = (loads: Map<string, FileLoads>, path: string): number => {
  const at = loads.get(path);
  return at ? at.requests - at.fromCache : 0;
};

/** The Cache-Control header of the first response for each mushaf file `page` loads. */
export function cacheHeaders(page: Page): Map<string, string> {
  const headers = new Map<string, string>();
  page.on('response', (r) => {
    const path = mushafPath(r.url());
    if (path && !headers.has(path)) headers.set(path, r.headers()['cache-control'] ?? '');
  });
  return headers;
}

/** What the hosts promise for a content-hashed file: a year, never revalidated. */
export const isImmutable = (header: string | undefined): boolean =>
  /\bimmutable\b/.test(header ?? '') && /\bmax-age=31536000\b/.test(header ?? '');
