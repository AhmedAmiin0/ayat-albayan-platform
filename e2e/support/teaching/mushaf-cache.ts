import { firstPageOfSurah, MUSHAF_FONT_PATH, mushafPagePath } from '@ab/shared/mushaf';
import type { Page } from '@playwright/test';
import { turn } from './mushaf';
import { isImmutable, networkLoads, type watchMushafLoads } from './mushaf-net';
import { jumpTo } from './mushaf-samples-load';

type Loads = Awaited<ReturnType<typeof watchMushafLoads>>;

interface RevisitInput {
  loads: Loads;
  headers: Map<string, string>;
  /** The surah the teacher is on now, and one opened long before (out of the ±1 window). */
  nearSurah: number;
  farSurah: number;
}

const requestsOf = (loads: Loads, path: string): number => loads.get(path)?.requests ?? 0;

/**
 * Turns next and back (the page stays within ±1, so no request may follow), then jumps back to
 * a page that left the window (the app asks again; the HTTP cache must answer).
 */
export async function revisits(pair: { teacher: Page; student: Page }, input: RevisitInput) {
  const near = mushafPagePath(firstPageOfSurah(input.nearSurah));
  const far = mushafPagePath(firstPageOfSurah(input.farSurah));
  const before = requestsOf(input.loads, near);
  await turn(pair.teacher, 'next');
  await turn(pair.teacher, 'prev');
  const nearAgain = requestsOf(input.loads, near) - before;
  await jumpTo(pair, input.farSurah);
  return {
    pageHeaderMissing: Number(!isImmutable(input.headers.get(near))),
    fontHeaderMissing: Number(!isImmutable(input.headers.get(MUSHAF_FONT_PATH))),
    nearAgain,
    farNetwork: networkLoads(input.loads, far),
    farRequests: requestsOf(input.loads, far),
  };
}
