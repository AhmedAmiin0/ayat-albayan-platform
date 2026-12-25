import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import type { ar } from '../../core/fixtures';
import { freshDigits, seedLead } from '../../core/messages';

// Two contacted leads with 60-character names, one spaced and one unbroken: the longest a card,
// a list row and the move dialog must hold without cutting a word (docs/77 «The screens»).

export const SPACED = 'عبد الرحمن محمد عبد الله الحسيني القرشي الهاشمي من مدينة الرياض';
const UNBROKEN = 'عبدالرحمنمحمدعبداللهالحسينيالقرشيالهاشميمنمدينةالرياضالجميلة';

/** One after the other: freshDigits() reads the clock, so two seeds in one millisecond collide. */
export async function seedLongNames(): Promise<void> {
  const seed = (name: string) =>
    seedLead({ phone: `+${freshDigits()}`, name, status: 'contacted', lastInboundHoursAgo: 0 });
  await seed(SPACED);
  await seed(UNBROKEN);
}

/** Opens the move dialog of the spaced card through its move button. */
export async function openMove(page: Page, words: typeof ar): Promise<void> {
  const name = words.crm.pipeline.card.moveSpoken.replace('{name}', SPACED);
  await page.getByRole('button', { name }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
}
