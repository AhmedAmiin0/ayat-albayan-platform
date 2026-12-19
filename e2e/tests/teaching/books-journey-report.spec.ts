import { randomUUID } from 'node:crypto';
import { ar, expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { BOOK_PAGES, reportPageLines } from '../../support/teaching/books';
import { pageMarks, postPageMarks, savedPageMarkCount } from '../../support/teaching/books-api';
import { seedRenderedBook, setBookEnabled } from '../../support/teaching/books-seed';
import { pdfHas, reportPdfText } from '../../support/teaching/mushaf-report';
import { seedLiveLesson } from '../../support/teaching/mushaf-room';

// docs/74 «Report», the journey's last step without LiveKit: the room's save call (as the room
// sends it; the live room itself is classroom-live.books.spec.ts) fills the report form with one
// line per book page; the teacher removes one, and the PDF prints the rest.

const R = ar.bookReport;
// Text read back from the PDF keeps Arabic in visual order with the lam-alef ligature unturned,
// so the PDF checks use a ligature-free word of the section title and Latin book titles.
const TITLE_WORD = 'صفحات';

test.describe('lesson books: the marks in the report', () => {
  test.beforeEach(async () => setSetting('report_form_v2', true));
  test.afterEach(async () => setSetting('report_form_v2', false));

  test('marks reach the form and the PDF; one removed; a disabled book keeps its title', async ({
    asRole,
    browser,
  }) => {
    test.setTimeout(240_000);
    const { lessonId, studentId } = await seedLiveLesson('طالبة الكتب');
    const keptTitle = 'Recitation Book Q7';
    const droppedTitle = 'Rules Book Z3';
    const kept = await seedRenderedBook(browser, { title: keptTitle, pages: BOOK_PAGES });
    const dropped = await seedRenderedBook(browser, { title: droppedTitle, pages: BOOK_PAGES });
    const on = (book: typeof kept, page: number) => ({
      book_id: book.id,
      book_version: book.version,
      page,
    });
    const body = {
      idempotency_key: randomUUID(),
      student_id: studentId,
      marks: pageMarks([
        { ...on(kept, 1), kind: 'mistake' },
        { ...on(kept, 1), kind: 'mistake' },
        { ...on(kept, 1), kind: 'note', note: 'أعد السطر الأول' },
        { ...on(dropped, 2), kind: 'tajweed' },
      ]),
    };
    const teacher = await asRole('teacher');
    expect(await postPageMarks(teacher, { lessonId, body })).toBe(200);
    expect(await savedPageMarkCount(lessonId)).toBe(4);
    // The same batch again (idempotency key) saves nothing new.
    expect(await postPageMarks(teacher, { lessonId, body })).toBe(200);
    expect(await savedPageMarkCount(lessonId)).toBe(4);

    // Disabled after the lesson: no new marks on it, but the report keeps its title.
    await setBookEnabled(kept.id, false);
    const late = {
      ...body,
      idempotency_key: randomUUID(),
      marks: pageMarks([{ ...on(kept, 3), kind: 'mistake' }]),
    };
    expect(await postPageMarks(teacher, { lessonId, body: late })).toBe(400);

    await teacher.goto(`/teacher/report/${lessonId}`);
    const form = reportPageLines(teacher);
    await expect(form.lines).toHaveCount(2);
    const keptLine = form.line(kept.id, 1);
    await expect(keptLine).toContainText(keptTitle);
    await expect(keptLine).toContainText(R.mistake.replace('{n}', '2'));
    await expect(keptLine).toContainText('أعد السطر الأول');
    await expect(form.line(dropped.id, 2)).toContainText(droppedTitle);
    await form.remove(dropped.id, 2).click();
    await expect(form.lines).toHaveCount(1);

    const v2 = ar.reports.v2;
    const attendance = teacher.getByRole('group', { name: v2.attendanceTitle });
    // The radio itself is visually hidden behind its chip; a person taps the chip's label.
    await attendance.getByText(v2.attendance.on_time, { exact: true }).click();
    await teacher.getByRole('button', { name: v2.send }).click();
    await expect(teacher.getByText(ar.reports.submitted)).toBeVisible();

    const pdf = await reportPdfText(lessonId);
    expect(R.title).toContain(TITLE_WORD);
    expect(pdfHas(pdf, TITLE_WORD)).toBe(true);
    expect(pdfHas(pdf, keptTitle)).toBe(true);
    expect(pdfHas(pdf, droppedTitle)).toBe(false);
    await teacher.context().close();
  });
});
