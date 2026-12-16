import { PAGE_COUNT } from '@ab/shared';
import { expect, test } from '../../support/core/fixtures';
import { LIVE, MEDIA_FLAGS } from '../../support/teaching/classroom-live';
import { setMushafEnabled } from '../../support/teaching/mushaf';
import {
  countMushafRequests,
  fontBytes,
  largestPageGz,
  mostRequests,
  setIsHashed,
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
import { coldFirstPage, jumpTo, renderTimes } from '../../support/teaching/mushaf-samples-load';

// docs/73 «Performance tests», loading part: the first page cold on throttled 4G (3 fresh
// contexts), page render (10 jumps to pages never opened), each file fetched once and then served
// from the app's cache, page files ≤ 8 KB gzip, the font ≤ 200 KB under a content-hash path.

const COLD_RUNS = 3;
const JUMPS = [10, 18, 26, 36, 50, 60, 70, 80, 95, 110];
/** A missing file is a missed budget. */
const NO_FILE = Number.MAX_SAFE_INTEGER;

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('shared page performance: loading and files', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(() => setMushafEnabled(true));
  test.afterEach(() => setMushafEnabled(false));

  test('cold first page, render, cache, page and font files', async ({ browser }) => {
    test.setTimeout(300_000);
    const { lessonId } = await seedLiveLesson('طالبة التحميل');
    const link = await guestLink(lessonId);
    const teacher = await openTeacher(browser, lessonId);
    const cold = await coldFirstPage(browser, { teacher, link, runs: COLD_RUNS });

    const student = await openStudent(browser, { link, name: 'طالبة العرض' });
    const requests = countMushafRequests(student);
    await shareMushaf(teacher, [student]);
    const pair = { teacher, student };
    const render = await renderTimes(pair, JUMPS);
    // Back to a page opened before: nothing may be fetched again.
    await jumpTo(pair, JUMPS[0] ?? 1);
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
      'requests-per-file': measured({
        value: mostRequests(requests),
        limit: 1,
        unit: 'requests',
        n: requests.size,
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
