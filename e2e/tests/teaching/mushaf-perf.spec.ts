import { expect, test } from '../../support/core/fixtures';
import { LIVE, MEDIA_FLAGS } from '../../support/teaching/classroom-live';
import { setMushafEnabled } from '../../support/teaching/mushaf';
import { measured, missed, timed, writePerf } from '../../support/teaching/mushaf-perf';
import { wordsOf } from '../../support/teaching/mushaf-probe';
import {
  closeAll,
  guestLink,
  openStudent,
  openTeacher,
  seedLiveLesson,
  shareMushaf,
} from '../../support/teaching/mushaf-room';
import {
  burstLost,
  liveMessageEntry,
  markLatencies,
  pointLatencies,
  turnLatencies,
} from '../../support/teaching/mushaf-samples';

// docs/73 «Performance tests», live part. 31 samples per series; only the first is dropped (it
// also opens the publisher's data channel). Page turns wait 300 ms between samples so the next
// page's prefetch (docs/73: next and previous pages kept ready) has run, as between real turns.

const SAMPLES = 31;
const MIN_N = 30;
const PREFETCH_MS = 300;
const BURST_MARKS = 30;

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('shared page performance: live messages', () => {
  // A retry would overwrite a missed budget with a lucky sample, so a miss fails at once.
  test.describe.configure({ retries: 0 });
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(() => setMushafEnabled(true));
  test.afterEach(() => setMushafEnabled(false));

  test('mark, point and turn latency, a 30-a-second burst, message size', async ({ browser }) => {
    test.setTimeout(300_000);
    const { lessonId } = await seedLiveLesson('طالبة الأداء');
    const teacher = await openTeacher(browser, lessonId);
    const student = await openStudent(browser, { link: await guestLink(lessonId), name: 'سهيلة' });
    await shareMushaf(teacher, [student]);
    const pair = { teacher, student, samples: SAMPLES };
    const [w1 = '', w2 = ''] = await wordsOf(teacher, 2);

    const mark = await markLatencies(pair, w1);
    const point = await pointLatencies(pair, [w2, w1]);
    const turns = await turnLatencies(pair, PREFETCH_MS);
    const lost = await burstLost(pair, BURST_MARKS);

    const series = { minN: MIN_N, dropFirst: true };
    const entries = {
      'mark-latency': timed({ samples: mark, limit: 250, ...series }),
      'point-latency': timed({ samples: point, limit: 250, ...series }),
      'page-turn-latency': timed({ samples: turns, limit: 300, ...series }),
      'burst-30-lost': measured({ value: lost, limit: 0, unit: 'marks', n: BURST_MARKS }),
      'message-bytes': await liveMessageEntry(teacher),
    };
    writePerf(entries);
    expect(missed(entries)).toEqual([]);
    await closeAll([teacher, student]);
  });
});
