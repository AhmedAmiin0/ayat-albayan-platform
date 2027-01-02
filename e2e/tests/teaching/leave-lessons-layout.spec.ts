import { LOCALE_STORAGE_KEY } from '@ab/core';
import en from '@ab/shared/i18n/en.json' with { type: 'json' };
import type { Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import { gotoLoaded } from '../../support/core/page-loaded';
import { probeScroll } from '../../support/platform/scroll-probe';
import {
  addLeave,
  dropLeaveScene,
  seedLeaveScene,
  setLeavePart,
} from '../../support/teaching/leave-lessons';

// The two pages of a leave keep one scroll area and never run off the side (docs/66 §1). Apart
// from platform/scroll-areas.spec.ts because they need the part on and a leave with lessons.

const SIZES = [
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
] as const;
/** Lower than a phone, so that two lessons are already longer than the page. */
const SHORT_PHONE = { width: 390, height: 560 };
const SAVE = { ar: ar.hr.standIn.web.save, en: en.hr.standIn.web.save };
const inEnglish = `localStorage.setItem(${JSON.stringify(LOCALE_STORAGE_KEY)}, 'en')`;

async function expectFits(page: Page, view: string): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    const { nested, sideways } = await probeScroll(page);
    const at = `${view} @${size.width}`;
    expect.soft(nested, `${at}: a scroller inside a scroller`).toEqual([]);
    expect.soft(sideways.frame, `${at}: the frame, sideways`).toBeLessThanOrEqual(0);
    expect.soft(sideways.document, `${at}: the page, sideways`).toBeLessThanOrEqual(0);
  }
}

/** The words of the bar that stands just above the end of the page's scroll area, if one does. */
async function barAtTheEnd(page: Page): Promise<string> {
  const box = await page.locator('[data-page-scroll]').boundingBox();
  if (!box) return '';
  const point = `${box.x + box.width / 2}, ${box.y + box.height - 10}`;
  return page.evaluate<string>(
    `document.elementFromPoint(${point})?.closest('.sticky')?.textContent ?? ''`,
  );
}

/** A thumb that slips under the save must not press a choice of another lesson. */
async function expectNothingUnderTheBar(page: Page, save: string): Promise<void> {
  await page.setViewportSize(SHORT_PHONE);
  const { frame } = await probeScroll(page);
  expect(frame, 'the lessons run on under the bar').toBe(true);
  await expect.poll(() => barAtTheEnd(page), 'at the start of the list').toContain(save);
  await page.locator('[data-page-scroll]').evaluate((box) => box.scrollTo(0, box.scrollHeight));
  await expect.poll(() => barAtTheEnd(page), 'at the end of the list').toContain(save);
}

for (const lang of ['ar', 'en'] as const) {
  test(`the leave pages fit every width (${lang})`, async ({ asRole }) => {
    test.skip(test.info().project.name !== 'desktop', 'sizes its own viewport; once is enough');
    test.setTimeout(90_000);
    const scene = await seedLeaveScene();
    try {
      await setLeavePart(true);
      const id = await addLeave(scene);
      const page = await asRole('admin');
      if (lang === 'en') await page.addInitScript(inEnglish);
      for (const path of ['/admin/leave-lessons', `/admin/leave-lessons/${id}`]) {
        await gotoLoaded(page, path);
        await expectFits(page, `${path} ${lang}`);
      }
      await expectNothingUnderTheBar(page, SAVE[lang]);
    } finally {
      await dropLeaveScene(scene);
    }
  });
}
