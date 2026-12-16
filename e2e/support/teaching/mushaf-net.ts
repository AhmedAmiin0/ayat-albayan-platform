import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { MUSHAF_SET } from '@ab/shared';
import type { Page } from '@playwright/test';

// Network side of the performance budgets: a throttled mobile link, the mushaf requests a page
// made, and the generated files as served from the staff app's public folder.

/**
 * Chrome DevTools' «Regular 4G» preset (Playwright has none of its own): 4 Mbit/s down,
 * 3 Mbit/s up, 20 ms latency. Applied with CDP Network.emulateNetworkConditions, so every
 * request of the page, the app bundle included, goes through it.
 */
export const REGULAR_4G = {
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

/** Counts the network requests `page` makes for each mushaf file (page JSON and font). */
export function countMushafRequests(page: Page): Map<string, number> {
  const counts = new Map<string, number>();
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (path.includes('/mushaf/')) counts.set(path, (counts.get(path) ?? 0) + 1);
  });
  return counts;
}

/** The highest number of requests made for one file (1 = each fetched once, then cached). */
export const mostRequests = (counts: Map<string, number>): number =>
  Math.max(0, ...counts.values());

const SET_DIR = join(import.meta.dirname, '../../../apps/staff-web/public/mushaf', MUSHAF_SET);
export const FONT_FILE = join(SET_DIR, 'amiri-quran.woff2');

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
