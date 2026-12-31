import { ar, expect, test } from '../../support/core/fixtures';
import { FAMILY_URL } from '../../support/core/family-host';
import { AR_LOCALE } from '../../support/core/locale';
import { setSetting } from '../../support/core/messages';
import { resetAbrar, seedLesson, withSql } from '../../support/core/schedule';
import { stubReset } from '../../support/core/wa-stub';
import { SINGLE_LINE } from '../../support/messaging/wa-lines';
import { closeCodes, codeSentTo, family, openCodes } from '../../support/people/family-sign-in';

// docs/71 Part 3: a join link opens the lesson after the WhatsApp code sign-in; families keep
// the Google Meet link while the classroom stays off for them.

const MEET = 'https://meet.google.com/abc-defg-hij';
const MINUTE = 60_000;
/** A day in minutes. */
const DAY = 24 * 60;

interface LessonAt {
  teacherId: string;
  studentId: string;
  inMinutes: number;
}

/** A booked lesson of Abrar's whose stored link is a Google Meet one. */
async function meetLesson({ teacherId, studentId, inMinutes }: LessonAt): Promise<string> {
  const startsAt = new Date(Date.now() + inMinutes * MINUTE);
  const id = await seedLesson({ teacherId, studentId, startsAt, minutes: 45 });
  await withSql((sql) => sql`update public.lessons set meeting_link = ${MEET} where id = ${id}`);
  return id;
}

test.describe('the lesson from a join link on the family host', () => {
  test.skip(SINGLE_LINE, 'E2E_LINES=single: no chat line, so no sign-in codes');
  test.beforeEach(async () => {
    test.skip(
      test.info().project.name !== 'desktop',
      'one browser: sign-in codes are rate limited',
    );
    await stubReset();
    await openCodes();
    await setSetting('family_meetings_in_app', false);
  });
  test.afterEach(closeCodes);

  test('a meeting invitation goes on to its page on the staff host, with no sign-in', async ({
    page,
    baseURL,
  }) => {
    const token = 'Ab_-012345678901234567890123456789012345678';
    await page.goto(`${FAMILY_URL}/join/${token}?m=a&s=b`);
    await expect(page).toHaveURL(new URL(`/m/${token}`, baseURL).href);
    await page.goto(`${FAMILY_URL}/join/${token}x`);
    await expect(page).toHaveURL(new RegExp(`^${FAMILY_URL}/`));
  });

  test('signed out → the code → the lesson; one Meet button', async ({ browser }) => {
    test.setTimeout(120_000);
    const teacherId = await resetAbrar();
    const mine = await family();
    const other = await family();
    const soon = await meetLesson({ teacherId, studentId: mine.studentId, inMinutes: 5 });
    const later = await meetLesson({ teacherId, studentId: mine.studentId, inMinutes: 3 * DAY });
    const theirs = await meetLesson({ teacherId, studentId: other.studentId, inMinutes: 5 });
    const page = await (await browser.newContext({ locale: AR_LOCALE })).newPage();

    await page.goto(`${FAMILY_URL}/join/${soon}`);
    await expect(page).toHaveURL(new RegExp(`/login\\?redirect=%2Flesson%2F${soon}`));
    await page.getByLabel(ar.familyAuth.phone).fill(mine.phone);
    await page.getByRole('button', { name: ar.familyAuth.sendCode }).click();
    const code = await codeSentTo(mine.phone);
    await page.getByLabel(ar.familyAuth.codeDigit.replace('{n}', '1')).fill(code);
    await expect(page).toHaveURL(new RegExp(`/lesson/${soon}(\\?studentId=)?$`));
    const join = page.getByRole('link', { name: ar.portal.join });
    await expect(join).toHaveAttribute('href', MEET);
    await expect(page.getByRole('link', { name: ar.portal.join })).toHaveCount(1);

    await page.goto(`${FAMILY_URL}/join/${later}`);
    await expect(page).toHaveURL(new RegExp(`/lesson/${later}(\\?studentId=)?$`));
    const [, tail = ''] = ar.portal.joinLink.early.split('{time}');
    await expect(page.getByText(tail.trim(), { exact: false })).toBeVisible();
    await expect(page.getByRole('link', { name: ar.portal.join })).toHaveCount(0);

    const refused = page.waitForResponse((r) => r.url().includes(`/portal/lessons/${theirs}/`));
    await page.goto(`${FAMILY_URL}/join/${theirs}`);
    expect((await refused).status()).toBe(404);
    await expect(page.getByText(ar.common.notFound)).toBeVisible();
    await expect(page.getByRole('link', { name: ar.portal.join })).toHaveCount(0);
    await page.context().close();
  });
});
