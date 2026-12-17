import { expect, test } from '../../support/core/fixtures';
import { stubReset } from '../../support/core/wa-stub';
import { familyClassroomOff, familyClassroomOn } from '../../support/teaching/family-classroom';
import { SINGLE_LINE } from '../../support/messaging/wa-lines';
import { seedPortalFamily } from '../../support/people/family-portal';
import { closeCodes, openCodes } from '../../support/people/family-sign-in';
import { expectConnected, LIVE, MEDIA_FLAGS } from '../../support/teaching/classroom-live';
import {
  expectStageReady,
  markWords,
  mushaf,
  setMushafEnabled,
  turn,
} from '../../support/teaching/mushaf';
import { sentPackets, wordAt } from '../../support/teaching/mushaf-probe';
import {
  closeAll,
  openGuardian,
  openTeacher,
  runningLessonOf,
  setMeetLink,
  shareMushaf,
} from '../../support/teaching/mushaf-room';

// docs/73: a guardian's token cannot publish data, so it cannot ask for the page; the teacher
// pushes the whole page (marks included) the moment the guardian connects.

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('a guardian who joins late', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.skip(SINGLE_LINE, 'E2E_LINES=single: no chat line, so no sign-in codes');
  test.beforeEach(async () => {
    test.skip(test.info().project.name !== 'desktop', 'one browser: sign-in codes are rate limited');
    await stubReset();
    await openCodes();
    await setMushafEnabled(true);
  });
  test.afterEach(async () => {
    await closeCodes();
    await setMushafEnabled(false);
    await familyClassroomOff();
  });

  test('gets the shared page and its marks unasked', async ({ browser }) => {
    test.setTimeout(150_000);
    const family = await seedPortalFamily();
    const lessonId = await runningLessonOf(family.first.id);
    await setMeetLink(lessonId, null);
    await familyClassroomOn(lessonId);
    const teacher = await openTeacher(browser, lessonId);
    await shareMushaf(teacher, []);
    const pageNo = await turn(teacher, 'next');
    const key = await wordAt(teacher, 2);
    await markWords(teacher, { tool: 'tajweed', keys: [key] });

    const { page: guardian, grant } = await openGuardian(browser, family);
    expect(grant.canPublishData).toBe(false);
    await expectConnected(teacher, 2);
    await expectStageReady(guardian, pageNo);
    await expect(mushaf(guardian).word(key)).toHaveAttribute('data-mark', 'tajweed');
    const pushed = (await sentPackets(teacher)).filter((p) => p.json.includes('"t":"sync"'));
    expect(pushed.length, 'the teacher pushed the page to the newcomer').toBeGreaterThan(0);
    await closeAll([teacher, guardian]);
  });
});
