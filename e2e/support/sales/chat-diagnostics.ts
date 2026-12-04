import type { Locator, Page } from '@playwright/test';
import { expect } from '../core/fixtures';

/** What the page threw while it loaded; read back by expectVisibleOrDescribe. */
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

interface Describe {
  page: Page;
  errors: readonly string[];
  timeout: number;
}

/**
 * CI artifacts are not always reachable, so a miss also prints what the page showed instead:
 * its URL, its accessibility tree and any uncaught errors. The assertion itself is unchanged.
 */
export async function expectVisibleOrDescribe(target: Locator, how: Describe): Promise<void> {
  try {
    await expect(target).toBeVisible({ timeout: how.timeout });
  } catch (miss) {
    const tree = await how.page.locator('body').ariaSnapshot().catch(() => '(no snapshot)');
    console.log(`[chat missing] ${how.page.url()}\n${tree}\n[page errors] ${how.errors.join(' | ')}`);
    throw miss;
  }
}
