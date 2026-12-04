import type { ConsoleMessage, Locator, Page, Request } from '@playwright/test';
import { expect } from '../core/fixtures';
import type { PageWatch } from './chat-diagnostics.types';

const LOUD = new Set(['error', 'warning']);

/** Records uncaught errors, console warnings and errors, and requests that have not settled. */
export function watchPage(page: Page): PageWatch {
  const errors: string[] = [];
  const lines: string[] = [];
  const pending = new Map<Request, number>();
  const onError = (e: Error): void => void errors.push(e.message);
  const onConsole = (m: ConsoleMessage): void => {
    if (LOUD.has(m.type())) lines.push(`${m.type()}: ${m.text()}`);
  };
  const onRequest = (r: Request): void => void pending.set(r, Date.now());
  const onSettled = (r: Request): void => void pending.delete(r);
  page.on('pageerror', onError);
  page.on('console', onConsole);
  page.on('request', onRequest);
  page.on('requestfinished', onSettled);
  page.on('requestfailed', onSettled);
  const stop = (): void => {
    page.off('pageerror', onError);
    page.off('console', onConsole);
    page.off('request', onRequest);
    page.off('requestfinished', onSettled);
    page.off('requestfailed', onSettled);
  };
  return { page, errors, console: lines, pending, stop };
}

const pendingLines = (watch: PageWatch): string =>
  [...watch.pending]
    .map(([r, at]) => `${r.method()} ${r.url()} (${Date.now() - at} ms)`)
    .join('\n');

/** Web locks held or waited for: the auth client serialises session reads through one. */
const locksOf = (page: Page): Promise<string> =>
  page
    .evaluate(async () => JSON.stringify(await navigator.locks.query()))
    .catch((e: unknown) => `(no locks: ${String(e)})`);

async function describe(watch: PageWatch): Promise<string> {
  const tree = await watch.page
    .locator('body')
    .ariaSnapshot()
    .catch(() => '(no snapshot)');
  return [
    `[chat missing] ${watch.page.url()}`,
    tree,
    `[page errors] ${watch.errors.join(' | ')}`,
    `[console] ${watch.console.join(' | ')}`,
    `[pending requests]\n${pendingLines(watch)}`,
    `[locks] ${await locksOf(watch.page)}`,
  ].join('\n');
}

/**
 * CI artifacts are not always reachable, so a miss also prints what the page showed instead: its
 * URL, accessibility tree, errors, console, unsettled requests and web locks. The assertion itself
 * is unchanged.
 */
export async function expectVisibleOrDescribe(
  target: Locator,
  watch: PageWatch,
  timeout: number,
): Promise<void> {
  try {
    await expect(target).toBeVisible({ timeout });
  } catch (miss) {
    console.log(await describe(watch));
    throw miss;
  } finally {
    watch.stop();
  }
}
