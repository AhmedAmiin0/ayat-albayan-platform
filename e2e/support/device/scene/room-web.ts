import type { Browser, Page } from '@playwright/test';
import { ar, expect } from '../../core/fixtures';
import { expectConnected } from '../../teaching/classroom-live';
import { bookRoom, expectBookPage } from '../../teaching/books';
import { expectStageReady, markWords, turn } from '../../teaching/mushaf';
import { wordAt } from '../../teaching/mushaf-probe';
import { openTeacher } from '../../teaching/mushaf-room';

// The other person in the room while the phone is filmed: the teacher in the staff web room
// (Playwright, fake camera and microphone), as the live classroom specs open her.

/** The teacher in the lesson's web room, connected with the phone (two people). */
export async function teacherInRoom(browser: Browser, lessonId: string): Promise<Page> {
  const teacher = await openTeacher(browser, lessonId);
  await expectConnected(teacher, 2);
  return teacher;
}

/** Shares the Quran page from the books sheet, turns it once and marks its second word. */
export async function teacherQuranPage(teacher: Page): Promise<void> {
  await bookRoom(teacher).button.click();
  await teacher.getByTestId('books-sheet-quran').click();
  await expectStageReady(teacher);
  await turn(teacher, 'next');
  // The room hides the page for the moment of a reconnect, common beside a busy emulator.
  await expect(async () => {
    await markWords(teacher, { tool: 'mistake', keys: [await wordAt(teacher, 1)] });
  }).toPass({ timeout: 60_000 });
}

/** Opens the book `title` for everyone and turns to its second page. */
export async function teacherBook(teacher: Page, title: string): Promise<void> {
  const ui = bookRoom(teacher);
  await ui.button.click();
  await ui.pick(title).click();
  await expectBookPage(teacher, 1);
  await ui.next.click();
  await expectBookPage(teacher, 2);
}

/** Allows the student's screen share ask from the banner. */
export async function teacherAllowsShare(teacher: Page): Promise<void> {
  const allow = teacher.getByRole('button', { name: ar.classroom.phoneShare.allow, exact: true });
  await allow.click({ timeout: 30_000 });
}
