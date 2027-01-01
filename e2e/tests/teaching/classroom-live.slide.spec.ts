import type { Page } from '@playwright/test';
import { expect, test } from '../../support/core/fixtures';
import { expectConnected, LIVE, MEDIA_FLAGS, shot } from '../../support/teaching/classroom-live';
import { mushaf, setMushafEnabled } from '../../support/teaching/mushaf';
import {
  closeAll,
  guestLink,
  openStudent,
  openTeacher,
  seedLiveLesson,
  shareMushaf,
} from '../../support/teaching/mushaf-room';
import { mouseSlide, touchScroll, touchSlide, wordLines } from '../../support/teaching/slide';

// docs/82 §5: a slide over a line of the shared page marks each word it crosses, seen live on the
// other side; a second slide switches nothing off, and a tap still toggles; a finger that
// scrolls marks nothing.

test.use({ launchOptions: { args: MEDIA_FLAGS } });

async function expectMarks(pages: Page[], keys: string[], kind: string): Promise<void> {
  for (const page of pages)
    for (const key of keys) await expect(mushaf(page).word(key)).toHaveAttribute('data-mark', kind);
}

test.describe('marking by sliding in the live room', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(() => setMushafEnabled(true));
  test.afterEach(() => setMushafEnabled(false));

  test('each crossed word is marked on both sides; a tap still works', async ({ browser }) => {
    test.setTimeout(180_000);
    const { lessonId } = await seedLiveLesson('طالب السحب');
    const teacher = await openTeacher(browser, lessonId);
    const student = await openStudent(browser, { link: await guestLink(lessonId), name: 'سالم' });
    await expectConnected(teacher, 2);
    await expectConnected(student, 2);
    await shareMushaf(teacher, [student]);
    const both = [teacher, student];
    const [line = [], next = [], ...rest] = (await wordLines(teacher)).filter(
      (keys) => keys.length > 2,
    );
    const [, tapped = ''] = line;
    const last = rest.at(-1) ?? [];
    const ends = (keys: string[]) => ({
      from: mushaf(teacher).word(keys[0] ?? ''),
      to: mushaf(teacher).word(keys.at(-1) ?? ''),
    });

    await mushaf(teacher).tool('mistake').click();
    await mouseSlide(teacher, ends(line));
    await expectMarks(both, line, 'mistake');
    await shot(teacher, 'slide-teacher');

    await mouseSlide(teacher, ends(line));
    await expectMarks(both, line, 'mistake');

    await mushaf(teacher).word(tapped).click();
    await expect(mushaf(student).word(tapped)).not.toHaveAttribute('data-mark', 'mistake');
    const others = line.filter((key) => key !== tapped);
    await expectMarks(both, others, 'mistake');

    await mushaf(teacher).tool('tajweed').click();
    await touchSlide(teacher, ends(next));
    await expectMarks(both, next, 'tajweed');

    const marks = teacher.locator('[data-mark]');
    const before = await marks.count();
    await touchScroll(teacher, mushaf(teacher).word(last[0] ?? ''));
    await expect(marks).toHaveCount(before);
    await closeAll(both);
  });
});
