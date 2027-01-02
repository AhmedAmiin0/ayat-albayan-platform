import { randomInt } from 'node:crypto';
import type { Page } from '@playwright/test';
import en from '@ab/shared/i18n/en.json' with { type: 'json' };
import { ar, expect, test } from '../../support/core/fixtures';
import { seedLead, setSetting } from '../../support/core/messages';
import { gotoLoaded } from '../../support/core/page-loaded';
import { withSql } from '../../support/core/schedule';
import { inEnglish } from '../../support/platform/scroll-areas';
import { dropDeals } from '../../support/sales/crm-pipeline/deal-race';
import { pipelineOf } from '../../support/sales/crm-pipeline/deals';
import { probeCuts } from '../../support/sales/crm-pipeline/layout';

// docs/77-crm-pipeline-plan Task 10: with crm_pipeline_enabled on and the custom source, a deal
// is created through the dialog and moved with the move dialog, in Arabic and English; a
// 60-character title and contact name read whole at 1280 and 390 px; pictures of the board, the
// dialog and the stages page go to e2e/screenshots/crm-pipeline/.

type Words = typeof ar;
const DEAL_WIDTHS = [1280, 390] as const;
const DIR = 'screenshots/crm-pipeline';
/** The app isolates a name inside a sentence (U+2068…U+2069), so its spoken names carry them. */
const isolated = (name: string) => `\u2068${name}\u2069`;

/** Nothing cut or sliced, and 44 px targets at 390 px: Part A's probe. */
async function expectWhole(page: Page, at: string) {
  const narrow = page.viewportSize()?.width === 390;
  const r = await probeCuts(page, narrow ? 44 : 0);
  expect.soft(r.cut, `${at}: cut text`).toEqual([]);
  expect.soft(r.sliced, `${at}: text sliced by its box`).toEqual([]);
  expect.soft(r.short, `${at}: buttons under 44 px`).toEqual([]);
}

const savePicture = (page: Page, name: string) =>
  page.screenshot({ path: `${DIR}/${name}.png`, fullPage: true });
const STAGES = ['تواصل أول في المسار المخصص', 'عرض السعر'];
let pipeline = { id: '', stages: [] as string[] };
let phone = '';

async function addDeal(page: Page, input: { words: Words; name: string; title: string }) {
  const D = input.words.crm.pipeline.deals;
  await page.getByRole('button', { name: D.new }).click();
  const dialog = page.getByRole('dialog', { name: D.new });
  await dialog.getByRole('searchbox', { name: D.contactSearch }).fill(input.name.slice(0, 12));
  const option = dialog.getByRole('radio', { name: input.name });
  await option.locator('xpath=ancestor::label').click();
  await expect(option).toBeChecked();
  await dialog.getByRole('textbox', { name: new RegExp(D.title) }).fill(input.title);
  return dialog;
}

test.describe('custom pipelines and deals', () => {
  test.beforeEach(async () => {
    test.skip(test.info().project.name !== 'desktop', 'one run: the source is academy-wide');
    phone = `+96658${String(randomInt(10_000_000)).padStart(7, '0')}`;
    pipeline = await withSql((sql) => sql.begin((tx) => pipelineOf(tx, STAGES)));
    await setSetting('crm_pipeline_enabled', true);
    await setSetting('crm_pipeline_source', 'custom');
  });
  test.afterEach(async () => {
    // A skipped project wrote nothing, and resetting the academy-wide source would race the run.
    if (test.info().project.name !== 'desktop') return;
    await setSetting('crm_pipeline_source', 'lead_status');
    await setSetting('crm_pipeline_enabled', false);
    await withSql((sql) => dropDeals(sql, { pipeline: pipeline.id, phones: [phone] }));
  });

  for (const lang of ['ar', 'en'] as const) {
    test(`a deal is created, moved and read whole (${lang})`, async ({ asRole }) => {
      test.setTimeout(120_000);
      const words = lang === 'ar' ? ar : en;
      const name = `${'جهة اتصال طويلة الاسم '.repeat(3)}${phone.slice(-4)}`.slice(0, 60);
      const title = 'باقة شهرية للأخوين مع مراجعة أسبوعية وحفظ جديد كل يوم سبت'.padEnd(60, 'ة');
      await seedLead({ phone, name, lastInboundHoursAgo: 0 });
      const page = await asRole('admin');
      if (lang === 'en') await page.addInitScript(inEnglish);
      await gotoLoaded(page, `/admin/pipeline?pipeline=${pipeline.id}&owner=all`);
      const dialog = await addDeal(page, { words, name, title });
      for (const width of DEAL_WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await expectWhole(page, `${lang} ${width} deal dialog`);
        await savePicture(page, `deal-dialog-${width}-${lang}`);
      }
      await page.setViewportSize({ width: 1280, height: 900 });
      await dialog.getByRole('button', { name: words.crm.pipeline.deals.save }).click();
      const card = page.getByRole('article', { name: title });
      await expect(card).toBeVisible({ timeout: 30_000 });
      const P = words.crm.pipeline;
      await card
        .getByRole('button', { name: P.card.moveSpoken.replace('{name}', isolated(title)) })
        .click();
      const move = page.getByRole('dialog', {
        name: P.deals.moveTitle.replace('{title}', isolated(title)),
      });
      await move.getByRole('button', { name: STAGES[1] }).click();
      await expect(page.getByRole('status').filter({ hasText: STAGES[1] })).toBeVisible();
      await expect(page.getByRole('region', { name: new RegExp(STAGES[1] ?? '') })).toContainText(
        title,
      );
      for (const width of DEAL_WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await expectWhole(page, `${lang} ${width} deal board`);
        await savePicture(page, `deal-board-${width}-${lang}`);
      }
    });
  }

  test('the stages page lists the pipeline with its stages, at both widths', async ({ asRole }) => {
    const page = await asRole('admin');
    await gotoLoaded(page, '/admin/pipeline/stages');
    const list = page.getByRole('list', { name: ar.crm.pipeline.stagesPage.title });
    await expect(list.getByRole('heading', { name: STAGES[0] })).toBeVisible({ timeout: 30_000 });
    for (const width of DEAL_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await expectWhole(page, `${width} stages page`);
      await savePicture(page, `stages-page-${width}-ar`);
    }
  });
});
