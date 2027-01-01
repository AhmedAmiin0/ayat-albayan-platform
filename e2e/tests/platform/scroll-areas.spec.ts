import { LOCALE_STORAGE_KEY } from '@ab/core';
import { periodDays } from '@ab/schedule';
import { localDateIn, wallToUtc } from '@ab/time';
import { expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { gotoLoaded } from '../../support/core/page-loaded';
import { resetAbrar, seedLesson, withSql } from '../../support/core/schedule';
import { expectOneScroller, SIZES } from '../../support/platform/one-scroller';
import { seedResponsiveScene } from '../../support/platform/responsive-scene';
import type { ResponsiveScene } from '../../support/platform/responsive-scene.types';

// One vertical scroll area per staff view (docs/66 §1): on a phone only the page frame scrolls;
// on a desktop the frame or one fill box scrolls, never one inside another, and at most one
// table box shows. The two-pane chats may scroll their list pane beside the log, never nested.
// Runs once (desktop project), sizing its own viewport; guard:scroll is the static half.

const ADMIN_PAGES = [
  '/admin',
  '/admin/students',
  '/admin/students/:student',
  '/admin/teachers',
  '/admin/users',
  '/admin/roles',
  '/admin/assistants',
  '/admin/schedule',
  '/admin/classrooms',
  '/admin/feedback',
  '/admin/activity',
  '/admin/translations',
  '/admin/book',
  '/admin/subscriptions',
  '/admin/payments',
  '/admin/invoices',
  '/admin/receivables',
  '/admin/payouts',
  '/admin/finance',
  '/admin/expenses',
  '/admin/pricing',
  '/admin/communications',
  '/admin/job-applicants',
  '/admin/short-links',
  '/admin/settings/values',
  '/admin/settings/communications',
  '/admin/settings/integrations',
  '/admin/settings/google',
  '/admin/inbox',
  '/admin/leads',
  '/admin/contacts',
] as const;
const TEACHER_PAGES = [
  '/teacher',
  '/teacher/students',
  '/teacher/reports',
  '/teacher/availability',
  '/teacher/calendar',
  '/teacher/earnings',
  '/teacher/payouts',
  '/teacher/feedback',
  '/teacher/inbox',
  '/teacher/messages',
] as const;
/** The chat mode opens one teacher chat page (docs/71 Part 2): in-app messages need app mode. */
const APP_MODE_PAGES: readonly string[] = ['/teacher/messages'];
const chatModeOf = (path: string) => (APP_MODE_PAGES.includes(path) ? 'app' : 'whatsapp');

/** The contacts list needs its section switched on (crm_contacts_enabled, off by default). */
const CONTACTS_PAGES: readonly string[] = ['/admin/contacts'];

const pathIn = (path: string, scene: ResponsiveScene) => path.replace(':student', scene.studentId);

const inEnglish = `localStorage.setItem(${JSON.stringify(LOCALE_STORAGE_KEY)}, 'en')`;

let scene: ResponsiveScene;
test.beforeAll(async ({ browser }) => {
  test.skip(test.info().project.name !== 'desktop', 'sizes its own viewport; once is enough');
  scene = await seedResponsiveScene(browser);
});
test.afterEach(async () => {
  await setSetting('teacher_student_chat_mode', 'whatsapp');
  await setSetting('crm_contacts_enabled', false);
});

const CASES = (['ar', 'en'] as const).flatMap((lang) => [
  ...ADMIN_PAGES.map((path) => ({ lang, role: 'admin' as const, path })),
  ...TEACHER_PAGES.map((path) => ({ lang, role: 'teacher' as const, path })),
]);

for (const { lang, role, path } of CASES) {
  test(`${role} ${path} has one scroll area (${lang})`, async ({ asRole }) => {
    test.setTimeout(60_000);
    await setSetting('teacher_student_chat_mode', chatModeOf(path));
    await setSetting('crm_contacts_enabled', CONTACTS_PAGES.includes(path));
    const page = await asRole(role);
    if (lang === 'en') await page.addInitScript(inEnglish);
    await gotoLoaded(page, pathIn(path, scene));
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await expectOneScroller(page, `${path} ${lang} @${size.width}x${size.height}`, path);
    }
  });
}

/** Tags at the 60-character name limit, spaced and unbroken: pills and selects stay in the row. */
const LONG_TAGS = ['وسم طويل جدا '.repeat(5).slice(0, 60), 'وسم'.repeat(20)];
const seedLongTag = () =>
  withSql(
    (sql) => sql`insert into public.tags (name)
      select unnest(${LONG_TAGS}::text[]) on conflict do nothing`,
  );

for (const path of ['/admin/contacts', '/admin/contacts/tags']) {
  test(`admin ${path} keeps a 60-character tag in one scroll area`, async ({ asRole }) => {
    test.setTimeout(60_000);
    await setSetting('crm_contacts_enabled', true);
    await seedLongTag();
    const page = await asRole('admin');
    await gotoLoaded(page, path);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await expectOneScroller(page, `${path} long tag @${size.width}x${size.height}`, path);
    }
  });
}

/** The e2e teacher reads her week in Cairo; its first day keeps both halves of the lesson in it. */
async function seedMidnightLesson(): Promise<void> {
  const tz = 'Africa/Cairo';
  const first = periodDays('week', localDateIn(new Date(), tz))[0] ?? '';
  const startsAt = wallToUtc(first, 23 * 60 + 45, tz);
  // Alone in her week, so its evening is the end of the hours drawn.
  const teacherId = await resetAbrar();
  await seedLesson({ teacherId, studentId: scene.studentId, startsAt, minutes: 30 });
}

// Last: it takes the scene's lesson away.
for (const lang of ['ar', 'en'] as const) {
  test(`teacher week with a lesson of 23:45 has one scroll area (${lang})`, async ({ asRole }) => {
    await seedMidnightLesson();
    const page = await asRole('teacher');
    if (lang === 'en') await page.addInitScript(inEnglish);
    await gotoLoaded(page, '/teacher/calendar?period=week');
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await expect(page.getByRole('button', { name: /سارة/ })).toHaveCount(2);
      await expectOneScroller(page, `23:45 ${lang} @${size.width}x${size.height}`, '');
    }
  });
}
