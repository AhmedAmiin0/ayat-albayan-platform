import { ar, expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { expectConnected, LIVE, MEDIA_FLAGS, shot } from '../../support/teaching/classroom-live';
import {
  BOOK_PAGES,
  bookRoom,
  expectBookPage,
  reportPageLines,
  setBooksEnabled,
  tapBookPage,
  watchBookPages,
} from '../../support/teaching/books';
import { savedPageMarkCount } from '../../support/teaching/books-api';
import { bookPdf } from '../../support/teaching/book-pdf';
import { bookByTitle, finishRender, seedRenderedBook } from '../../support/teaching/books-seed';
import {
  closeAll,
  guestLink,
  openStudent,
  openTeacher,
  seedLiveLesson,
} from '../../support/teaching/mushaf-room';

// docs/74 «Tests», the live part (books-journey.spec.ts holds the library and the report): the
// teacher opens a book in the lesson, the student follows its pages, a ring shows on the
// student's screen live, and the save sends it to the lesson report. The second test starts from
// the teacher's own upload in the room (books.upload_own), not an admin's library book.

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('a lesson book in the live room', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(async () => {
    await setBooksEnabled(true);
    await setSetting('report_form_v2', true);
  });
  test.afterEach(async () => {
    await setBooksEnabled(false);
    await setSetting('report_form_v2', false);
  });

  test('open, follow, mark live, turn, save to the report', async ({ browser }) => {
    test.setTimeout(180_000);
    const { lessonId } = await seedLiveLesson('طالب الكتاب المباشر');
    // A retry finds the last run's book in the sheet too: a title of its own.
    const title = `كتاب الحلقة المباشرة ${Date.now() % 1e6}`;
    const book = await seedRenderedBook(browser, { title, pages: BOOK_PAGES });
    const teacher = await openTeacher(browser, lessonId);
    const student = await openStudent(browser, { link: await guestLink(lessonId), name: 'سالم' });
    await expectConnected(teacher, 2);
    await expectConnected(student, 2);
    watchBookPages(teacher);
    watchBookPages(student);
    const T = bookRoom(teacher);
    const S = bookRoom(student);

    await T.button.click();
    await T.pick(title).click();
    for (const page of [teacher, student]) await expectBookPage(page, 1);
    await expect(S.button).toHaveCount(0);
    await shot(teacher, 'books-teacher-open');
    await shot(student, 'books-student-follows');

    await tapBookPage(teacher, { tool: 'mistake', x: 0.5, y: 0.4 });
    for (const page of [teacher, student])
      await expect(bookRoom(page).ring('mistake')).toHaveCount(1);
    await expect(T.marks.getByRole('listitem')).toHaveCount(1);

    await T.next.click();
    await expectBookPage(student, 2);
    await expect(S.rings).toHaveCount(0);
    await T.prev.click();
    await expectBookPage(student, 1);
    await expect(S.ring('mistake')).toHaveCount(1);

    await T.saveMarks.click();
    await expect.poll(() => savedPageMarkCount(lessonId), { timeout: 15_000 }).toBe(1);
    await teacher.goto(`/teacher/report/${lessonId}`);
    const form = reportPageLines(teacher);
    await expect(form.line(book.id, 1)).toContainText(title);
    await closeAll([teacher, student]);
  });

  test('a teacher uploads a PDF in the room, it turns ready, opens, follows, marks', async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const { lessonId } = await seedLiveLesson('طالب كتاب المعلم');
    const title = `ملف المعلم ${Date.now() % 1e6}`;
    const pdf = bookPdf({ pages: BOOK_PAGES, label: `teacher upload ${Date.now()}` });
    const teacher = await openTeacher(browser, lessonId);
    const student = await openStudent(browser, { link: await guestLink(lessonId), name: 'سالم' });
    await expectConnected(teacher, 2);
    await expectConnected(student, 2);
    watchBookPages(teacher);
    watchBookPages(student);
    const T = bookRoom(teacher);
    const S = bookRoom(student);

    await T.button.click();
    const upload = teacher.getByTestId('books-upload');
    const file = { name: `${title}.pdf`, mimeType: 'application/pdf', buffer: pdf };
    await upload.getByLabel(ar.bookRoom.upload.pick).setInputFiles(file);
    await expect(teacher.getByTestId('books-own')).toContainText(ar.bookRoom.upload.preparing);
    const queued = await bookByTitle(title);
    expect([queued.audience, queued.render_queued_at === null]).toEqual(['owner', false]);
    // The e2e stack has no PDF sandbox: books-seed ends the render as the job would.
    await finishRender(browser, { title, pages: BOOK_PAGES });
    await expect(T.pick(title)).toBeVisible({ timeout: 20_000 });
    await expect(teacher.getByTestId('books-own')).toHaveCount(0);
    await shot(teacher, 'books-teacher-upload-ready');

    await T.pick(title).click();
    for (const page of [teacher, student]) await expectBookPage(page, 1);
    await T.next.click();
    await expectBookPage(student, 2);
    await tapBookPage(teacher, { tool: 'mistake', x: 0.4, y: 0.5 });
    await expect(S.ring('mistake')).toHaveCount(1);
    await T.saveMarks.click();
    await expect.poll(() => savedPageMarkCount(lessonId), { timeout: 15_000 }).toBe(1);
    await teacher.goto(`/teacher/report/${lessonId}`);
    await expect(reportPageLines(teacher).line(queued.id, 2)).toContainText(title);
    await closeAll([teacher, student]);
  });
});
