import { ar, expect, test } from '../../support/core/fixtures';
import { expectConnected, LIVE, MEDIA_FLAGS } from '../../support/teaching/classroom-live';
import { mushaf, setMushafEnabled } from '../../support/teaching/mushaf';
import {
  closeAll,
  guestLink,
  MEET_LINK,
  openStudent,
  openTeacher,
  seedLiveLesson,
  setMeetLink,
} from '../../support/teaching/mushaf-room';

// docs/73 «Scope now»: the admin switch classroom_mushaf_enabled hides the share button
// everywhere, and a Meet lesson (its own meeting link) never shows it, switch on or off.

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('the share button: admin switch and Meet lessons', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.afterEach(() => setMushafEnabled(false));

  test('switch off: no button for anyone; switch on: the teacher has it', async ({ browser }) => {
    test.setTimeout(120_000);
    await setMushafEnabled(false);
    const { lessonId } = await seedLiveLesson('طالبة المفتاح');
    const teacher = await openTeacher(browser, lessonId);
    const student = await openStudent(browser, { link: await guestLink(lessonId), name: 'هند' });
    await expectConnected(teacher, 2);
    await expectConnected(student, 2);
    await expect(teacher.getByRole('toolbar', { name: ar.classroom.controls })).toBeVisible();
    await expect(mushaf(teacher).share).toHaveCount(0);
    await expect(mushaf(student).share).toHaveCount(0);

    // The same room with the switch on: the button is there, so its absence above was the switch.
    await setMushafEnabled(true);
    // GET /settings/public is served with max-age=60; a reload alone reads the cached answer.
    const cdp = await teacher.context().newCDPSession(teacher);
    await cdp.send('Network.clearBrowserCache');
    await teacher.reload();
    await expectConnected(teacher, 2);
    await expect(mushaf(teacher).share).toBeVisible();
    await expect(mushaf(student).share).toHaveCount(0);
    await closeAll([teacher, student]);
  });

  test('a Meet lesson shows no button, even with the switch on', async ({ browser }) => {
    test.setTimeout(90_000);
    await setMushafEnabled(true);
    const { lessonId } = await seedLiveLesson('طالبة ميت');
    await setMeetLink(lessonId, MEET_LINK);
    const teacher = await openTeacher(browser, lessonId);
    await expect(teacher.getByRole('toolbar', { name: ar.classroom.controls })).toBeVisible({
      timeout: 20_000,
    });
    await expect(mushaf(teacher).share).toHaveCount(0);
    await closeAll([teacher]);
  });
});
