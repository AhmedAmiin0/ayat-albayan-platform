import { LOCALE_STORAGE_KEY } from '@ab/core';
import type { Page } from '@playwright/test';
import { expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { gotoLoaded } from '../../support/core/page-loaded';
import { withSql } from '../../support/core/schedule';
import { seedResponsiveScene } from '../../support/platform/responsive-scene';
import type { ResponsiveScene } from '../../support/platform/responsive-scene.types';
import { probeScroll } from '../../support/platform/scroll-probe';

// One vertical scroll area per staff view (docs/66 §1): on a phone only the page frame scrolls;
// on a desktop the frame or one fill box scrolls, never one inside another, and at most one
// table box shows. The two-pane chats may scroll their list pane beside the log, never nested.
// Runs once (desktop project), sizing its own viewport; guard:scroll is the static half.

const SIZES = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
] as const;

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
/** The two-pane chats (docs/66 §1 exceptions): a list pane and a log may both scroll. */
const PANES = ['/admin/inbox', '/admin/leads', '/teacher/inbox', '/teacher/messages'];

/** The chat mode opens one teacher chat page (docs/71 Part 2): in-app messages need app mode. */
const APP_MODE_PAGES: readonly string[] = ['/teacher/messages'];
const chatModeOf = (path: string) => (APP_MODE_PAGES.includes(path) ? 'app' : 'whatsapp');

/** The contacts list needs its section switched on (crm_contacts_enabled, off by default). */
const CONTACTS_PAGES: readonly string[] = ['/admin/contacts'];

const pathIn = (path: string, scene: ResponsiveScene) => path.replace(':student', scene.studentId);

/** The scrollers a view may show: none inside the frame on a phone, one at a desktop width. */
const allowedAt = (path: string, phone: boolean) => {
  const panes = PANES.includes(path) ? 1 : 0;
  return { inner: phone ? panes * 2 : 1 + panes };
};

async function expectOneScroller(page: Page, at: string, path: string) {
  const p = await probeScroll(page);
  const phone = page.viewportSize()?.width === 390;
  const scrollers = p.inner.length + (p.frame && !phone ? 1 : 0);
  const allowed = allowedAt(path, phone).inner;
  const frameNote = p.frame ? `; frame +${p.frameOver}px: ${p.below.join(', ')}` : '';
  expect.soft(scrollers, `${at}: ${p.inner.join(', ')}${frameNote}`).toBeLessThanOrEqual(allowed);
  expect.soft(p.nested, `${at}: a scroller inside a scroller`).toEqual([]);
  expect.soft(p.tableBoxes, `${at}: table boxes`).toBeLessThanOrEqual(1);
  expect.soft(p.sideways.frame, `${at}: the frame scrolls sideways`).toBeLessThanOrEqual(0);
  expect.soft(p.sideways.document, `${at}: the document scrolls sideways`).toBeLessThanOrEqual(0);
}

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
