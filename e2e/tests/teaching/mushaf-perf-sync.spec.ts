import { MUSHAF_SYNC_MAX_BYTES } from '@ab/shared/mushaf';
import type { Page } from '@playwright/test';
import { expect, test } from '../../support/core/fixtures';
import { LIVE, MEDIA_FLAGS } from '../../support/teaching/classroom-live';
import { mushaf, setMushafEnabled, turn, wordSel } from '../../support/teaching/mushaf';
import { measured, missed, timed, writePerf } from '../../support/teaching/mushaf-perf';
import { burst, markArrival, sentPackets, wordKeys } from '../../support/teaching/mushaf-probe';
import {
  closeAll,
  guestLink,
  openStudent,
  openTeacher,
  seedLiveLesson,
  shareMushaf,
} from '../../support/teaching/mushaf-room';

// docs/73 «Performance tests»: a late joiner with 200 marks in the lesson is synced within 1 s,
// timed from the student's own sync-request packet (stamped as it is sent) to the last mark of the
// teacher's current page shown on the student. Three late joiners, each a fresh context.

const MARKS = 200;
const JOINERS = 3;
/** Marks sent this far apart while seeding, faster than any teacher. */
const SEED_GAP_MS = 10;

/** The teacher marks `MARKS` words page by page; the keys marked on the page it ends on. */
async function seedMarks(teacher: Page): Promise<string[]> {
  await mushaf(teacher).tool('mistake').click();
  let left = MARKS;
  let last: string[] = [];
  while (left > 0) {
    last = (await wordKeys(teacher)).slice(0, left);
    await burst(teacher, { sels: last.map(wordSel), gapMs: SEED_GAP_MS });
    left -= last.length;
    if (left > 0) await turn(teacher, 'next');
  }
  await expect(mushaf(teacher).marked).toHaveCount(last.length);
  return last;
}

/** Epoch time of the student's sync-request packet. */
async function syncRequestAt(student: Page): Promise<number> {
  const asked = async () =>
    (await sentPackets(student)).find((p) => p.json.includes('"t":"sync-request"'))?.t ?? null;
  await expect.poll(asked, { timeout: 20_000, intervals: [10, 25, 50] }).not.toBeNull();
  return (await asked()) ?? Number.NaN;
}

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('shared page performance: late joiner sync', () => {
  // A retry would overwrite a missed budget with a lucky sample, so a miss fails at once.
  test.describe.configure({ retries: 0 });
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(() => setMushafEnabled(true));
  test.afterEach(() => setMushafEnabled(false));

  test('200 marks reach a late joiner within 1 s, in sync chunks under the cap', async ({
    browser,
  }) => {
    test.setTimeout(300_000);
    const { lessonId } = await seedLiveLesson('طالبة المزامنة');
    const link = await guestLink(lessonId);
    const teacher = await openTeacher(browser, lessonId);
    await shareMushaf(teacher, []);
    const onPage = await seedMarks(teacher);

    const synced: number[] = [];
    for (let i = 0; i < JOINERS; i += 1) {
      const student = await openStudent(browser, { link, name: `متأخرة ${i + 1}` });
      const since = await syncRequestAt(student);
      const shown = [];
      for (const key of onPage)
        shown.push(await markArrival(student, { key, kind: 'mistake' }, { since }));
      synced.push(Math.max(...shown) - since);
      await closeAll([student]);
    }

    const chunks = (await sentPackets(teacher)).filter((p) => p.json.startsWith('{"t":"sync"'));
    const biggest = Math.max(0, ...chunks.map((p) => p.m));
    const entries = {
      'late-join-200-marks': timed({
        samples: synced,
        limit: 1_000,
        minN: JOINERS,
        dropFirst: false,
      }),
      'sync-chunk-bytes': measured({
        value: chunks.length > 0 ? biggest : Number.MAX_SAFE_INTEGER,
        limit: MUSHAF_SYNC_MAX_BYTES,
        unit: 'bytes',
        n: chunks.length,
      }),
    };
    writePerf(entries);
    expect(missed(entries)).toEqual([]);
    await closeAll([teacher]);
  });
});
