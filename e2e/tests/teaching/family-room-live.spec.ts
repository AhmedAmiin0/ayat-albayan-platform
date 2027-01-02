import { ar, expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { withSql } from '../../support/core/schedule';
import { stubReset } from '../../support/core/wa-stub';
import { SINGLE_LINE } from '../../support/messaging/wa-lines';
import { closeCodes, openCodes } from '../../support/people/family-sign-in';
import { guardianSignIn, seedPortalFamily } from '../../support/people/family-portal';
import {
  barRows,
  BOARD,
  LIVE,
  MEDIA_FLAGS,
  roomPage,
  shot,
} from '../../support/teaching/classroom-live';
import { fillsCentred, holdUpright, pictureOf } from '../../support/teaching/upright-camera';

// Family live room; needs LIVEKIT_URL, skipped in CI without it.

const R = ar.roomFlow;
const M = ar.mobileRoom;
const SMALL_PHONE = { width: 360, height: 640 };

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('the family room on the family host', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.skip(SINGLE_LINE, 'E2E_LINES=single: no chat line, so no sign-in codes');
  test.beforeEach(async () => {
    test.skip(
      test.info().project.name !== 'desktop',
      'one browser: sign-in codes are rate limited',
    );
    await stubReset();
    await openCodes();
    await setSetting('family_chat_enabled', true);
  });
  test.afterEach(async () => {
    await setSetting('family_chat_enabled', false);
    await closeCodes();
  });

  test('device check, waiting for the teacher, leave asks first, «رجوع» to the card', async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const family = await seedPortalFamily();
    // The running lesson without its own link: our classroom is the way in.
    const [lesson] = await withSql(
      (sql) => sql<{ id: string }[]>`update public.lessons set meeting_link = null
      where id in (select lesson_id from public.lesson_students where student_id = ${family.first.id})
        and starts_at <= now() and ends_at > now() returning id`,
    );
    const page = await roomPage(browser, null);
    await holdUpright(page);
    await guardianSignIn(page, family.phone);
    const open = ar.portal.app.home.open.replace('{name}', family.first.name);
    await page
      .getByRole('article', { name: family.first.name })
      .getByRole('button', { name: open })
      .click();

    await page.getByRole('button', { name: ar.portal.join }).first().click();
    await expect(page.getByRole('heading', { name: R.check.title, exact: true })).toBeVisible();
    const preview = page.getByRole('region', { name: R.check.title });
    expect(fillsCentred(await pictureOf(preview))).toBe(true);
    await shot(page, 'family-check');
    const join = page.getByRole('button', { name: M.preview.join, exact: true });
    await page.setViewportSize(SMALL_PHONE);
    await expect(join).toBeInViewport({ ratio: 1 });
    await join.click();

    await expect(page.getByText(R.waiting.title)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(ar.classroom.error.classroom_not_configured)).toHaveCount(0);
    await shot(page, 'family-waiting');

    const teacher = await roomPage(browser, 'teacher');
    await teacher.goto(`/classroom/${lesson?.id ?? ''}`);
    await teacher.getByRole('button', { name: BOARD.toggle, exact: true }).click();
    await expect(page.getByRole('img', { name: BOARD.title })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: M.controls.chat })).toBeVisible();
    expect(await barRows(page)).toBe(1);
    await shot(page, 'family-board');
    await teacher.context().close();

    await page.getByRole('button', { name: ar.classroom.leave, exact: true }).click();
    const ask = page.getByRole('dialog', { name: M.leaveAsk.title });
    await ask.getByRole('button', { name: M.leaveAsk.stay, exact: true }).click();
    await expect(ask).toHaveCount(0);
    await page.getByRole('button', { name: ar.classroom.leave, exact: true }).click();
    await page
      .getByRole('dialog', { name: M.leaveAsk.title })
      .getByRole('button', { name: M.controls.leave })
      .click();
    await expect(page.getByText(ar.classroom.ended)).toBeVisible();
    await shot(page, 'family-left');

    await page.getByRole('button', { name: M.back, exact: true }).click();
    await expect(page.getByRole('button', { name: ar.portal.join }).first()).toBeVisible();
    await page.context().close();
  });
});
