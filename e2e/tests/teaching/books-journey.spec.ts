import { counted } from '@ab/core';
import { ar, expect, test } from '../../support/core/fixtures';
import { USERS } from '../../support/core/users';
import { bookPdf, bookVersion } from '../../support/teaching/book-pdf';
import { BOOK_PAGES, library } from '../../support/teaching/books';
import { roomBookTitles } from '../../support/teaching/books-api';
import { bookByTitle, bookTeachers, finishRender } from '../../support/teaching/books-seed';
import { abrarTeacherId } from '../../support/teaching/lesson-resources';
import { seedLiveLesson } from '../../support/teaching/mushaf-room';

// docs/74 «Tests», the library part of the journey (no LiveKit needed): the admin uploads a
// 3-page PDF, it turns ready, is assigned to the test teacher and switched off and on. The e2e
// stack has no PDF sandbox, so books-seed finishes the render the job would do. The marks' way
// into the report is books-journey-report.spec.ts; the live room classroom-live.books.spec.ts.

const L = ar.bookLibrary;

test.describe('lesson books: the library', () => {
  test('upload a 3-page PDF, ready, assigned to the teacher, switched off and on', async ({
    asRole,
    browser,
  }) => {
    test.setTimeout(120_000);
    const { lessonId } = await seedLiveLesson('طالب المكتبة');
    // A retry or the phone project finds the last run's book in the list: a title of its own.
    const title = `كتاب رحلة الاختبار ${Date.now() % 1e6}`;
    const pdf = bookPdf({ pages: BOOK_PAGES, label: `e2e journey ${Date.now()}` });
    const admin = await asRole('admin');
    const lib = library(admin);
    await admin.goto('/admin/lesson-books');
    await lib.uploadButton.click();
    const notPdf = { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('notes') };
    await lib.file.setInputFiles(notPdf);
    await expect(lib.upload.getByText(L.uploadDialog.problem.type)).toBeVisible();
    await expect(lib.send).toBeDisabled();
    await lib.file.setInputFiles({ name: 'book.pdf', mimeType: 'application/pdf', buffer: pdf });
    await lib.title.fill(title);
    await lib.send.click();
    await expect(lib.upload.getByRole('status')).toHaveText(L.uploadDialog.stage.processing);
    await admin.keyboard.press('Escape');
    await expect(lib.upload).toHaveCount(0);
    const row = lib.row(title);
    await expect(row).toContainText(L.status.processing);

    // «uploaded» checked the stored bytes and queued books.render for this exact file.
    const queued = await bookByTitle(title);
    expect(queued.version).toBe(bookVersion(pdf));
    expect(queued.render_queued_at).not.toBeNull();
    const ready = await finishRender(browser, { title, pages: BOOK_PAGES });
    expect([ready.status, ready.page_count]).toEqual(['ready', BOOK_PAGES]);
    await admin.reload();
    await expect(row).toContainText(L.status.ready);
    await expect(row).toContainText(counted(L.pages, BOOK_PAGES));

    // An admin upload starts «chosen» with nobody: no teacher sees it yet.
    const teacher = await asRole('teacher');
    expect(await roomBookTitles(teacher, lessonId)).not.toContain(title);
    await row.getByRole('button', { name: L.actions.assign }).click();
    const assign = lib.assign(title);
    await assign.getByRole('button', { name: ar.common.save }).click();
    await expect(assign.getByText(L.assignDialog.needTeacher)).toBeVisible();
    await assign.getByRole('checkbox', { name: USERS.teacher.fullName, exact: true }).check();
    await assign.getByRole('button', { name: ar.common.save }).click();
    await expect(assign).toHaveCount(0);
    expect(await bookTeachers(ready.id)).toEqual([await abrarTeacherId()]);
    expect(await roomBookTitles(teacher, lessonId)).toContain(title);

    // Switched off it leaves every picker; nothing is deleted.
    await lib.toggle(title).click();
    await expect(lib.toggle(title)).not.toBeChecked();
    await expect.poll(() => roomBookTitles(teacher, lessonId)).not.toContain(title);
    await lib.toggle(title).click();
    await expect(lib.toggle(title)).toBeChecked();
    await expect.poll(() => roomBookTitles(teacher, lessonId)).toContain(title);
    await Promise.all([admin.context().close(), teacher.context().close()]);
  });
});
