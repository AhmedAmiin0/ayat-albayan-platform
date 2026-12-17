import { PAGE_COUNT } from '@ab/shared';
import { expect, test } from '../../support/core/fixtures';
import { LIVE, MEDIA_FLAGS } from '../../support/teaching/classroom-live';
import { setMushafEnabled } from '../../support/teaching/mushaf';
import { revisits } from '../../support/teaching/mushaf-cache';
import {
  cacheHeaders,
  fontBytes,
  largestPageGz,
  setIsHashed,
  watchMushafLoads,
} from '../../support/teaching/mushaf-net';
import { measured, missed, timed, writePerf } from '../../support/teaching/mushaf-perf';
import {
  closeAll,
  guestLink,
  openStudent,
  openTeacher,
  seedLiveLesson,
  shareMushaf,
} from '../../support/teaching/mushaf-room';
import { coldFirstPage, jumpTo, soloRenderTimes } from '../../support/teaching/mushaf-samples-load';

// docs/73 «Performance tests», loading part: the first page cold on throttled 4G (3 fresh
// contexts), page render (34 pages never opened, on the teacher alone), page files ≤ 8 KB gzip,
// the font ≤ 200 KB under a content-hash path, and the caching, each check proving one thing:
// - cache-header-*: the server (vite preview here, with the production hosts' rule) answers a page
//   file and the font with Cache-Control immutable, max-age a year;
// - near-revisit-requests: back on a page within ±1 of the open one, the browser makes no request
//   at all (the app keeps those pages in memory);
// - far-revisit-network: back on a page that left the ±1 window, the app asks again, and every such
//   request is answered by the browser's HTTP cache (CDP), never by the server.

const COLD_RUNS = 3;
const FIRST_JUMP = 10;
const LAST_JUMP = 110;
// Over thirty page renders, so the p95 is a percentile and not the single slowest sample.
const STEPS = 33;
const JUMPS = [...Array.from({ length: STEPS }, (_, i) => FIRST_JUMP + 3 * i), LAST_JUMP];
/** A missing file is a missed budget. */
const NO_FILE = Number.MAX_SAFE_INTEGER;

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('shared page performance: loading and files', () => {
  // A retry would overwrite a missed budget with a lucky sample, so a miss fails at once.
  test.describe.configure({ retries: 0 });
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(() => setMushafEnabled(true));
  test.afterEach(() => setMushafEnabled(false));

  test('cold first page, render, cache, page and font files', async ({ browser }) => {
    test.setTimeout(300_000);
    const { lessonId } = await seedLiveLesson('طالبة التحميل');
    const link = await guestLink(lessonId);
    const teacher = await openTeacher(browser, lessonId);
    const cold = await coldFirstPage(browser, { teacher, link, runs: COLD_RUNS });
    const render = await soloRenderTimes(teacher, JUMPS);

    const student = await openStudent(browser, { link, name: 'طالبة العرض' });
    const headers = cacheHeaders(student);
    const loads = await watchMushafLoads(student);
    await shareMushaf(teacher, [student]);
    const pair = { teacher, student };
    for (const surah of [FIRST_JUMP, LAST_JUMP]) await jumpTo(pair, surah);
    const surahs = { nearSurah: LAST_JUMP, farSurah: FIRST_JUMP };
    const cache = await revisits(pair, { loads, headers, ...surahs });
    const pages = largestPageGz();
    const font = fontBytes();

    const entries = {
      'first-page-cold-4g': timed({
        samples: cold,
        limit: 1_000,
        minN: COLD_RUNS,
        dropFirst: false,
      }),
      'page-render': timed({ ...render, limit: 50, minN: JUMPS.length, dropFirst: false }),
      'page-file-gz-bytes': measured({
        value: pages.files > 0 ? pages.bytes : NO_FILE,
        limit: 8 * 1024,
        unit: 'bytes',
        n: pages.files,
      }),
      'page-files-missing': measured({ value: PAGE_COUNT - pages.files, limit: 0, unit: 'files' }),
      'cache-header-page': measured({ value: cache.pageHeaderMissing, limit: 0, unit: 'missing' }),
      'cache-header-font': measured({ value: cache.fontHeaderMissing, limit: 0, unit: 'missing' }),
      'near-revisit-requests': measured({ value: cache.nearAgain, limit: 0, unit: 'requests' }),
      'far-revisit-network': measured({
        value: cache.farNetwork,
        limit: 1,
        unit: 'requests',
        n: cache.farRequests,
        note: 'the first load only; a revisit past ±1 is served by the HTTP cache',
      }),
      'font-bytes': measured({
        value: font > 0 ? font : NO_FILE,
        limit: 200 * 1024,
        unit: 'bytes',
      }),
      'font-immutable-path': measured({
        value: Number(!setIsHashed()),
        limit: 0,
        unit: 'unhashed',
        note: 'served under /mushaf/<content hash>/: the host caches it as immutable',
      }),
    };
    writePerf(entries);
    expect(missed(entries)).toEqual([]);
    await closeAll([teacher, student]);
  });
});
