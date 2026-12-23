import { expect, test } from '../../support/core/fixtures';
import {
  finishRecording,
  flows,
  saveLogs,
  seedDeviceFamily,
  shot,
  startRecording,
  stopRecording,
  teacherAllowsShare,
  teacherBook,
  teacherInRoom,
  teacherQuranPage,
} from '../../support/device';
import { MEDIA_FLAGS } from '../../support/teaching/classroom-live';
import { seedRenderedBook } from '../../support/teaching/books-seed';

// The family app in a live lesson on the emulator (DEVICE_APP=family): the teacher, in the web
// room, shares the Quran page and a book, which the phone follows; the student asks to share the
// screen, she allows it, and the share is filmed for Google Play. A test student (docs/56) may
// capture, so the film shows the app; nothing on screen is staged.

const BOOK = 'كتاب تجربة الجهاز';

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('the family app in a live lesson', () => {
  test.skip(process.env.DEVICE_APP !== 'family', 'android-device.yml only (DEVICE_APP=family)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('follows the Quran page and a book, then shares its screen', async ({ browser }) => {
    test.setTimeout(30 * 60_000);
    const family = await seedDeviceFamily(true);
    await seedRenderedBook(browser, { title: BOOK, pages: 3 });
    const failed = flows([
      ['family/sign-in', { CODE: family.first.code, PASSWORD: family.password }],
      ['family/room-join', {}],
    ]);
    const teacher = await teacherInRoom(browser, family.lessonId);
    teacher.setDefaultTimeout(60_000);
    failed.push(...flows([['family/share-ask', {}]]));
    await teacherAllowsShare(teacher);
    const film = startRecording('play-video-family.mp4', 60);
    failed.push(...flows([['family/share-video', { WHO: 'family' }], stopRecording]));
    await finishRecording(film, 'play-video-family.mp4');
    const steps = [
      ['quran-page', () => teacherQuranPage(teacher)],
      ['book', () => teacherBook(teacher, BOOK)],
    ] as const;
    for (const [name, step] of steps) {
      const done = await step().then(() => true, () => false);
      shot(`family-6x-${name}`);
      await teacher.screenshot({ path: `${process.env.SHOTS ?? '.'}/teacher-web-${name}.png` });
      failed.push(...(done ? [] : [`teacher ${name}`]));
    }
    saveLogs('family-room');
    await teacher.context().close();
    expect(failed).toEqual([]);
  });
});
