import { LOCALE_STORAGE_KEY } from '@ab/core';
import type { Page } from '@playwright/test';
import { expect, test } from '../../support/core/fixtures';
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
    } finally {
      await dropLeaveScene(scene);
    }
  });
}
