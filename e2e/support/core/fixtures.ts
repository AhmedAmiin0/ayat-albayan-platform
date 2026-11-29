import { test as base, expect, type Page } from '@playwright/test';
import ar from '@ab/shared/i18n/ar.json' with { type: 'json' };
import { z } from 'zod';
import { authFile, USERS } from './users';
import { AR_LOCALE } from './locale';
import { forgetProfileLocale } from './profile-locale';

type Role = keyof typeof USERS;

/** Logs in through the real login form. */
export async function loginViaUi(page: Page, role: Role): Promise<void> {
  const user = USERS[role];
  await page.goto('/login');
  await page.getByLabel(ar.auth.email).fill(user.email);
  await page.getByLabel(ar.auth.password).fill(user.password);
  await page.getByRole('button', { name: ar.auth.submit }).click();
}

/**
 * `asRole('admin')` gives a page already signed in via the saved storageState
 * (created by auth.setup.ts), so journeys skip the login form.
 */
export const test = base.extend<{ asRole: (role: Role) => Promise<Page> }>({
  asRole: async ({ browser }, use) => {
    const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = [];
    await use(async (role) => {
      await forgetProfileLocale(USERS[role].email);
      const ctx = await browser.newContext({ storageState: authFile(role), locale: AR_LOCALE });
      contexts.push(ctx);
      return ctx.newPage();
    });
    await Promise.all(contexts.map((c) => c.close()));
  },
});

/** The part of a booking reply the specs read: the created lessons' ids. */
export const bookedLessonsSchema = z.object({ lessons: z.array(z.object({ id: z.string() })) });

/** A signed download link reply. */
export const signedUrlSchema = z.object({ url: z.string() });

export { ar, expect };
