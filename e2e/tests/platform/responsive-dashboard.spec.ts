import { LOCALE_STORAGE_KEY } from '@ab/core';
import en from '@ab/shared/i18n/en.json' with { type: 'json' };
import type { Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import { removeDashboardExpense, seedDashboard } from '../../support/finance/money-dashboard';
import { resetAbrar } from '../../support/core/schedule';

// The dashboard never overflows sideways. The admin frame is viewport-high and its
// work page scrolls inside `[data-page-scroll]` (PageFrame), so sideways overflow shows up THERE,
// not on the document (responsive.spec.ts measures the document). Wide tables must scroll in their
// own box; nothing may widen the page. Runs once (desktop project), sizing its own viewport.

const WIDTHS = [360, 390, 768, 1024, 1440] as const;

/** How far the work page's scroll box is wider than its frame (0 = no sideways scroll). */
const frameOverflow = (page: Page) =>
  page.evaluate<number>(
    "(() => { const el = document.querySelector('[data-page-scroll]'); return el ? el.scrollWidth - el.clientWidth : 99999; })()",
  );
const documentOverflow = (page: Page) => page.evaluate<number>('document.scrollingElement.scrollWidth - window.innerWidth');

async function expectNoSideways(page: Page, at: string) {
  expect.soft(await frameOverflow(page), `${at}: the page frame`).toBeLessThanOrEqual(0);
  expect.soft(await documentOverflow(page), `${at}: the document`).toBeLessThanOrEqual(0);
}

/** Money and leads draw a chart first (docs/66 UX-R2-6): measure it, then the wide table view. */
async function measureViews(page: Page, at: string, tableWord: string) {
  await expectNoSideways(page, `${at} chart`);
  const toTable = page.getByRole('button', { name: tableWord, exact: true });
  for (const button of await toTable.all()) await button.click();
  await expectNoSideways(page, `${at} table`);
}

test.describe('the dashboard never scrolls sideways', () => {
  test.afterEach(removeDashboardExpense);

  for (const lang of ['ar', 'en'] as const) {
    test(`/admin at 360, 390, 768, 1024 and 1440px in ${lang === 'ar' ? 'Arabic (RTL)' : 'English (LTR)'}`, async ({ asRole }) => {
      test.skip(test.info().project.name !== 'desktop', 'sizes its own viewport; once is enough');
      test.setTimeout(180_000);
      const dict = lang === 'ar' ? ar : en;
      const teacherId = await resetAbrar();
      await seedDashboard(teacherId); // leads, a paid and an unpaid package, lessons, an expense: every table has rows
      const page = await asRole('admin');
      if (lang === 'en') await page.addInitScript(`localStorage.setItem(${JSON.stringify(LOCALE_STORAGE_KEY)}, 'en')`);

      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        // One section per tab (docs/66 UX-R2-5): each tab with a wide table is measured.
        for (const [tab, table] of [
          ['leads', dict.dashboard.bySource],
          ['money', dict.dashboard.byMonth],
          ['week', dict.dashboard.teacherLoad],
        ] as const) {
          await page.goto(`/admin?tab=${tab}`);
          await page.waitForLoadState('networkidle');
          await expect(page.getByRole('table', { name: table })).toBeAttached();
          await measureViews(page, `/admin?tab=${tab} ${lang} @${width}px`, dict.dashboard.chartView.table);
        }
      }
    });
  }
});
