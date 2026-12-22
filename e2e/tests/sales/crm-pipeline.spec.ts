import type { Page } from '@playwright/test';
import en from '@ab/shared/i18n/en.json' with { type: 'json' };
import { ar, expect, test } from '../../support/core/fixtures';
import { freshDigits, seedLead, setSetting } from '../../support/core/messages';
import { gotoLoaded } from '../../support/core/page-loaded';
import { withSql } from '../../support/core/schedule';
import { inEnglish } from '../../support/platform/scroll-areas';

// docs/77-crm-pipeline-plan Task 12: with crm_pipeline_enabled on, a card dragged from «new» to
// «lost» asks first (a confirm move), then moves once confirmed, in RTL and in LTR;
// with the switch off the page shows only the not-found line.

type Words = typeof ar;
const WAIT = { timeout: 30_000, intervals: [500, 1_000, 2_000] };

const statusOf = (phone: string) =>
  withSql(async (sql) => {
    const [l] = await sql<{ s: string }[]>`select status::text s from public.leads
      where phone_e164 = ${phone}`;
    return l?.s;
  });

async function dragToLost(page: Page, input: { name: string; words: Words }) {
  const lost = input.words.enums.leadStatus.lost;
  const card = page.getByRole('article', { name: input.name });
  const column = page.getByRole('region', { name: new RegExp(`^${lost}`) });
  // The browser's own drag events with one shared DataTransfer: the last column sits outside the
  // board's sideways scroll, where a mouse drag cannot reach it.
  const data = await page.evaluateHandle(() => new DataTransfer());
  await card.dispatchEvent('dragstart', { dataTransfer: data });
  await column.dispatchEvent('dragover', { dataTransfer: data });
  await column.dispatchEvent('drop', { dataTransfer: data });
  await page.getByRole('button', { name: input.words.crm.pipeline.move.confirm }).click();
}

test.describe('the sales pipeline (crm_pipeline_enabled on)', () => {
  test.beforeEach(async () => {
    test.skip(test.info().project.name !== 'desktop', 'one run: the switch is academy-wide');
    await setSetting('crm_pipeline_enabled', true);
  });
  test.afterEach(async () => setSetting('crm_pipeline_enabled', false));

  for (const lang of ['ar', 'en'] as const) {
    test(`a drag from new to lost asks, then moves (${lang})`, async ({ asRole }) => {
      test.setTimeout(90_000);
      const words = lang === 'ar' ? ar : en;
      const digits = freshDigits();
      const phone = `+${digits}`;
      const name = `عميل المسار ${digits.slice(-4)}`;
      await seedLead({ phone, name, lastInboundHoursAgo: 0 });
      const page = await asRole('admin');
      if (lang === 'en') await page.addInitScript(inEnglish);
      await gotoLoaded(page, '/admin/pipeline?owner=all&stage=new');
      await expect(page.getByRole('article', { name })).toBeVisible({ timeout: 30_000 });
      await dragToLost(page, { name, words });
      await expect.poll(() => statusOf(phone), WAIT).toBe('lost');
    });
  }
});

test('the pipeline answers only the not-found line while its section is off', async ({ asRole }) => {
  test.skip(test.info().project.name !== 'desktop', 'one run: the switch is academy-wide');
  await setSetting('crm_pipeline_enabled', false);
  const page = await asRole('admin');
  await gotoLoaded(page, '/admin/pipeline');
  await expect(page.getByText(ar.common.notFound)).toBeVisible();
  await expect(page.getByRole('heading', { name: ar.crm.pipeline.title })).toHaveCount(0);
});
