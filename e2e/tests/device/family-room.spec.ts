import type { Page } from '@playwright/test';
import { expect, test } from '../../support/core/fixtures';
import {
  finishRecording,
  flows,
  longConsent,
  pageShares,
  saveLogs,
  seedDeviceFamily,
  startRecording,
  stopRecording,
  teacherAllowsShare,
  teacherBook,
  teacherInRoom,
  teacherQuranPage,
} from '../../support/device';
import { expectConnected, MEDIA_FLAGS } from '../../support/teaching/classroom-live';
import { seedRenderedBook } from '../../support/teaching/books-seed';

// The family app in a live lesson on the emulator (DEVICE_APP=family): the teacher, in the web
// room, allows the student's ask to share the screen, which is filmed for Google Play, then shares
// the Quran page and a book, which the phone follows. A test student (docs/56) may
// capture, so the film shows the app; nothing on screen is staged.

const BOOK = 'كتاب تجربة الجهاز';

/**
 * The phone's flows hold this process, which freezes the teacher's browser until the room drops it:
 * the page is shared once that browser has been back in the room for a while.
 */
async function settled(teacher: Page): Promise<void> {
  await teacher.waitForTimeout(10_000);
  await expectConnected(teacher, 2);
}

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('the family app in a live lesson', () => {
  test.skip(process.env.DEVICE_APP !== 'family', 'android-device.yml only (DEVICE_APP=family)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('shares its screen, then follows the Quran page and a book', async ({ browser }) => {
    test.setTimeout(30 * 60_000);
    const family = await seedDeviceFamily(true);
    await seedRenderedBook(browser, { title: BOOK, pages: 3 });
    const failed = flows([
      ['family/sign-in', { CODE: family.first.code, PASSWORD: family.password }],
      ['family/room-join', {}],
    ]);
    const teacher = await teacherInRoom(browser, family.lessonId);
    failed.push(...flows([['family/share-ask', {}]]));
    await teacherAllowsShare(teacher);
    const film = startRecording('play-video-family.mp4', 180);
    failed.push(...flows([['family/share-video', { WHO: 'family' }], stopRecording]));
    await finishRecording(film, 'play-video-family.mp4');
    failed.push(...flows(longConsent('family')));
    await settled(teacher);
    await teacherQuranPage(teacher);
    failed.push(...flows([['family/follow-quran', {}]]));
    await teacherBook(teacher, BOOK);
    failed.push(...flows([['family/follow-book', {}]]));
    const page = pageShares('student', ['family/book-back', {}]);
    saveLogs('family-room');
    await teacher.context().close();
    expect([...failed, ...page.failed]).toEqual([]);
    // A student's page area keeps 60 % of the phone, and never under 40 % small or in a large font.
    expect(page.normal).toBeGreaterThanOrEqual(0.6);
    expect(Math.min(page.small, page.font)).toBeGreaterThanOrEqual(0.4);
  });
});
