import type { APIRequestContext } from '@playwright/test';
import { z } from 'zod';
import { ar, expect, test } from '../../support/core/fixtures';
import { FAMILY_URL } from '../../support/core/family-host';
import { AR_LOCALE } from '../../support/core/locale';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { stubReset } from '../../support/core/wa-stub';
import { SINGLE_LINE } from '../../support/messaging/wa-lines';
import { guardianSignIn, seedPortalFamily } from '../../support/people/family-portal';
import { closeCodes, openCodes } from '../../support/people/family-sign-in';
import { apiAs, tokenOf } from '../../support/teaching/lesson-flow';

// docs/81 §3: a family sees the meeting its child is invited to in the child's chat while it can be
// joined. LiveKit is absent in e2e, so nobody enters the room; invented names only.

const M = ar.meetingLive;
const SIZES = [
  { width: 1280, height: 800 },
  { width: 360, height: 740 },
];

/** The child subscribed with its lessons' teacher assigned: the chat opens. */
const openChat = (studentId: string) =>
  withSql(
    (sql) => sql`update public.students s set status = 'active', teacher_id = (
        select l.teacher_id from public.lessons l
        join public.lesson_students ls on ls.lesson_id = l.id
        where ls.student_id = ${studentId} limit 1)
      where s.id = ${studentId}`,
  );

async function instantMeeting(request: APIRequestContext, title: string, studentId: string) {
  const call = apiAs(request, await tokenOf(USERS.admin.email, USERS.admin.password));
  const invitees = [{ kind: 'student', studentId }];
  const created = await call('post', '/meetings', { title, invitees });
  expect(created.status()).toBe(201);
  const { id } = z.object({ id: z.string() }).parse(await created.json());
  return { end: async () => call('post', `/meetings/${id}/end`) };
}

test.describe('the running meeting in the family chat', () => {
  test.skip(SINGLE_LINE, 'E2E_LINES=single: no chat line, so no sign-in codes');
  test.beforeEach(async () => {
    test.skip(test.info().project.name !== 'desktop', 'sign-in codes are rate limited: one run');
    await stubReset();
    await openCodes();
    // A boolean parameter would reach jsonb as the string "true": the literal.
    await withSql(
      (sql) => sql`insert into public.settings (key, value)
        values ('family_chat_enabled', 'true') on conflict (key) do update set value = 'true'`,
    );
  });
  test.afterEach(async () => {
    await withSql((sql) => sql`delete from public.settings where key = 'family_chat_enabled'`);
    await closeCodes();
  });

  test('an instant meeting shows its bar at both sizes; ended, the bar is gone', async ({
    browser,
    request,
  }) => {
    test.setTimeout(120_000);
    const family = await seedPortalFamily();
    await openChat(family.first.id);
    const title = `متابعة ${Date.now() % 100_000}`;
    const meeting = await instantMeeting(request, title, family.first.id);

    const page = await (await browser.newContext({ locale: AR_LOCALE })).newPage();
    await guardianSignIn(page, family.phone);
    const bar = page.getByRole('region', { name: M.open });
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.goto(`${FAMILY_URL}/children/${family.first.id}?tab=chat`);
      await expect(bar).toContainText(title);
      await expect(bar.getByRole('button', { name: M.joinLabel })).toBeInViewport();
    }

    expect((await meeting.end()).status()).toBe(204);
    const read = page.waitForResponse((r) => r.url().endsWith('/meetings/running'));
    await page.reload();
    expect(await (await read).json()).toMatchObject({ running: null });
    await expect(page.getByRole('button', { name: ar.lessonLive.call.call })).toBeVisible();
    await expect(bar).toHaveCount(0);
    await page.context().close();
  });
});
