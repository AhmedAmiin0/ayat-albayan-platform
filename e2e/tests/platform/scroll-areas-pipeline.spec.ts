import { expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { gotoLoaded } from '../../support/core/page-loaded';
import { withSql } from '../../support/core/schedule';
import { expectOneScroller, SIZES } from '../../support/platform/one-scroller';
import { inEnglish } from '../../support/platform/scroll-areas';
import { makeAssistant } from '../../support/sales/assistant-api';
import { signInSales } from '../../support/sales/sales-portal';

// docs/66 §1 for the pipeline board (docs/77-crm-pipeline-plan Task 12): 12 leads in one stage and
// one in the last, the switch on for the page only; one scroll area at every size, as the admin
// and as sales, in Arabic and English. Desktop project only: it sizes its own viewport.

const seedBoard = () =>
  withSql(
    (sql) => sql`insert into public.leads (phone_e164, name, status, last_inbound_at)
      select '+9665000069' || lpad(g::text, 2, '0'), 'عميل المسار ' || g,
        case when g = 13 then 'lost' else 'contacted' end::public.lead_status, now()
      from generate_series(1, 13) g
      on conflict do nothing`,
  );

/** The filled stage's heading: the board itself, not any group of the shell, has loaded. */
const FULL_STAGE = '#pipeline-stage-contacted';

test.beforeAll(async () => {
  test.skip(test.info().project.name !== 'desktop', 'sizes its own viewport; once is enough');
  await seedBoard();
});
test.beforeEach(() => setSetting('crm_pipeline_enabled', true));
test.afterEach(() => setSetting('crm_pipeline_enabled', false));

for (const lang of ['ar', 'en'] as const) {
  test(`admin /admin/pipeline has one scroll area (${lang})`, async ({ asRole }) => {
    test.setTimeout(60_000);
    const page = await asRole('admin');
    if (lang === 'en') await page.addInitScript(inEnglish);
    await gotoLoaded(page, '/admin/pipeline?owner=all');
    await expect(page.locator(FULL_STAGE)).toBeVisible({ timeout: 30_000 });
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await expectOneScroller(page, `/admin/pipeline ${lang} @${size.width}`, '/admin/pipeline');
    }
  });

  test(`sales /sales/pipeline has one scroll area (${lang})`, async ({ browser }) => {
    test.setTimeout(60_000);
    const sales = await makeAssistant(`pipeline-scroll-${lang}`);
    const page = await signInSales(browser, sales.email);
    if (lang === 'en') await page.addInitScript(inEnglish);
    await page.goto('/sales/pipeline?owner=all');
    await expect(page.locator(FULL_STAGE)).toBeVisible({ timeout: 30_000 });
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await expectOneScroller(page, `/sales/pipeline ${lang} @${size.width}`, '/sales/pipeline');
    }
  });
}

for (const size of SIZES.filter((s) => s.width > 390))
  test(`a stage heading stays in view at its 10th card (${size.width}×${size.height})`, async ({
    asRole,
  }) => {
    test.setTimeout(60_000);
    const page = await asRole('admin');
    await page.setViewportSize(size);
    await gotoLoaded(page, '/admin/pipeline?owner=all&tab=board');
    const heading = page.locator(FULL_STAGE);
    await expect(heading).toBeVisible({ timeout: 30_000 });
    const tenth = page.locator('section').filter({ has: heading }).getByRole('article').nth(9);
    await tenth.scrollIntoViewIfNeeded({ timeout: 30_000 });
    await expect(tenth).toBeInViewport();
    await expect(heading).toBeInViewport();
  });
