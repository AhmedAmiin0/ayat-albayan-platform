import { expect, test } from '../../support/core/fixtures';
import { stubReset } from '../../support/core/wa-stub';
import { familyClassroomOff, familyClassroomOn } from '../../support/teaching/family-classroom';
import { SINGLE_LINE } from '../../support/messaging/wa-lines';
import { seedPortalFamily } from '../../support/people/family-portal';
import { closeCodes, openCodes } from '../../support/people/family-sign-in';
import { expectConnected, LIVE, MEDIA_FLAGS, shot } from '../../support/teaching/classroom-live';
import {
  expectStageReady,
  markWords,
  mushaf,
  setMushafEnabled,
  turn,
} from '../../support/teaching/mushaf';
import { wordAt } from '../../support/teaching/mushaf-probe';
import {
  closeAll,
  guestLink,
  openGuardian,
  openStudent,
  openTeacher,
  runningLessonOf,
  setMeetLink,
  shareMushaf,
} from '../../support/teaching/mushaf-room';

// docs/73 «Feature tests»: the teacher shares the page, the student (guest link) and the guardian
// (family portal) follow it, a mark shows on every screen live, page turns carry the followers.

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('the shared Quran page: teacher, student and guardian', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.skip(SINGLE_LINE, 'E2E_LINES=single: no chat line, so no sign-in codes');
  test.beforeEach(async () => {
    test.skip(
      test.info().project.name !== 'desktop',
      'one browser: sign-in codes are rate limited',
    );
    await stubReset();
    await openCodes();
    await setMushafEnabled(true);
  });
  test.afterEach(async () => {
    await closeCodes();
    await setMushafEnabled(false);
    await familyClassroomOff();
  });

  test('share, mark and turn: the student and the guardian follow live', async ({ browser }) => {
    test.setTimeout(180_000);
    const family = await seedPortalFamily();
    const lessonId = await runningLessonOf(family.first.id);
    await setMeetLink(lessonId, null);
    await familyClassroomOn(lessonId);
    const teacher = await openTeacher(browser, lessonId);
    const student = await openStudent(browser, { link: await guestLink(lessonId), name: 'سهيلة' });
    const { page: guardian } = await openGuardian(browser, family);
    await expectConnected(teacher, 3);
    await expectConnected(student, 3);
    const followers = [student, guardian];

    const first = await shareMushaf(teacher, followers);
    await expect(mushaf(student).share).toHaveCount(0);
    await shot(teacher, 'mushaf-teacher-shared');
    await shot(student, 'mushaf-student-follows');
    await shot(guardian, 'mushaf-guardian-follows');

    const key = await wordAt(teacher, 2);
    await markWords(teacher, { tool: 'mistake', keys: [key] });
    for (const page of [teacher, ...followers])
      await expect(mushaf(page).word(key)).toHaveAttribute('data-mark', 'mistake');
    await expect(mushaf(guardian).watchStatus).toBeVisible();
    await expect(mushaf(teacher).marks).toContainText(await mushaf(teacher).word(key).innerText());

    const next = await turn(teacher, 'next');
    for (const page of followers) await expectStageReady(page, next);
    await shot(student, 'mushaf-student-next-page');
    await turn(teacher, 'prev');
    for (const page of followers) {
      await expectStageReady(page, first);
      await expect(mushaf(page).word(key)).toHaveAttribute('data-mark', 'mistake');
    }

    // Sharing off closes the page for everyone.
    await mushaf(teacher).share.click();
    await expect(mushaf(teacher).share).toHaveAttribute('aria-pressed', 'false');
    for (const page of followers) await expect(mushaf(page).stage).toHaveCount(0);
    await closeAll([teacher, student, guardian]);
  });
});
