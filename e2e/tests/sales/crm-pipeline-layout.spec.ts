import type { Page } from '@playwright/test';
import en from '@ab/shared/i18n/en.json' with { type: 'json' };
import { ar, expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { gotoLoaded } from '../../support/core/page-loaded';
import { inEnglish } from '../../support/platform/scroll-areas';
import { emptyPipeline, probeCuts, topOfFirstCard } from '../../support/sales/crm-pipeline/layout';
import { openMove, seedLongNames, SPACED } from '../../support/sales/crm-pipeline/long-names';

// docs/77-crm-pipeline-plan «The screens» at real widths: with a 60-character name (one spaced,
// one unbroken) no time, count or button label is cut, no line is sliced by the edge of its box,
// and buttons are 44 px high at 390; the board, the list, the move dialog (its list and its
// confirmation), an empty stage, the off page and the dark theme are saved to
// e2e/screenshots/crm-pipeline/.

const WIDTHS = [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
] as const;
const DIR = 'screenshots/crm-pipeline';

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${DIR}/${name}.png`, fullPage: true });
}

async function expectWhole(page: Page, at: string) {
  const narrow = page.viewportSize()?.width === 390;
  const r = await probeCuts(page, narrow ? 44 : 0);
  expect.soft(r.cut, `${at}: cut text`).toEqual([]);
  expect.soft(r.sliced, `${at}: text sliced by its box`).toEqual([]);
  expect.soft(r.short, `${at}: buttons under 44 px`).toEqual([]);
}

test.describe('the sales pipeline at real widths', () => {
  test.beforeEach(async () => {
    test.skip(test.info().project.name !== 'desktop', 'one run: the switch is academy-wide');
    await setSetting('crm_pipeline_enabled', true);
  });
  test.afterEach(async () => setSetting('crm_pipeline_enabled', false));

  for (const lang of ['ar', 'en'] as const)
    for (const size of WIDTHS)
      test(`nothing is cut (${lang}, ${size.width} px)`, async ({ asRole }) => {
        test.setTimeout(120_000);
        const words = lang === 'ar' ? ar : en;
        const tag = `${lang}-${size.width}`;
        await seedLongNames();
        const page = await asRole('admin');
        if (lang === 'en') await page.addInitScript(inEnglish);
        await page.setViewportSize(size);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const tab = size.width === 390 ? 'list' : 'board';
        await gotoLoaded(page, `/admin/pipeline?owner=all&stage=contacted&tab=${tab}`);
        await expect(page.getByRole('article', { name: SPACED }).first()).toBeVisible({
          timeout: 30_000,
        });
        test.info().annotations.push({
          type: 'top of the first card',
          description: `${tag}: ${await topOfFirstCard(page)} px`,
        });
        await expectWhole(page, `${tag} ${tab}`);
        await shot(page, `${tab}-${tag}`);
        if (tab === 'board') {
          await gotoLoaded(page, '/admin/pipeline?owner=all&stage=contacted&tab=list');
          await expect(page.getByRole('article', { name: SPACED }).first()).toBeVisible();
          await expectWhole(page, `${tag} list`);
          await shot(page, `list-${tag}`);
        }
        await openMove(page, words);
        await expectWhole(page, `${tag} move dialog`);
        await shot(page, `move-${tag}`);
        const lost = words.enums.leadStatus.lost;
        await page.getByRole('dialog').getByRole('button', { name: lost, exact: true }).click();
        await expect(
          page.getByRole('button', { name: words.crm.pipeline.move.confirm }),
        ).toBeVisible();
        await expectWhole(page, `${tag} move confirm`);
        await shot(page, `move-confirm-${tag}`);
        await page.keyboard.press('Escape');
        await emptyPipeline(page);
        // The empty line is the wait: the inbox's own reads may still run beside it.
        await page.goto(`/admin/pipeline?owner=all&stage=contacted&tab=${tab}`);
        await expect(page.getByText(words.crm.pipeline.states.empty).first()).toBeVisible();
        await shot(page, `empty-${tag}`);
      });

  for (const size of WIDTHS)
    test(`the off page (${size.width} px)`, async ({ asRole }) => {
      await setSetting('crm_pipeline_enabled', false);
      const page = await asRole('admin');
      await page.setViewportSize(size);
      await gotoLoaded(page, '/admin/pipeline');
      await expect(page.getByText(ar.common.notFound)).toBeVisible();
      await shot(page, `off-ar-${size.width}`);
    });

  for (const size of WIDTHS)
    test(`the dark theme (${size.width} px)`, async ({ asRole }) => {
      test.setTimeout(90_000);
      await seedLongNames();
      const page = await asRole('admin');
      // As the screens capture sets it: the scheme and the saved theme before the first paint.
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await page.addInitScript(() => localStorage.setItem('ayat-theme', 'dark'));
      await page.setViewportSize(size);
      const tabs = size.width === 390 ? (['list'] as const) : (['board', 'list'] as const);
      for (const tab of tabs) {
        await gotoLoaded(page, `/admin/pipeline?owner=all&stage=contacted&tab=${tab}`);
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(page.getByRole('article', { name: SPACED }).first()).toBeVisible({
          timeout: 30_000,
        });
        await shot(page, `${tab}-dark-${size.width}`);
      }
      await openMove(page, ar);
      await shot(page, `move-dark-${size.width}`);
    });
});
