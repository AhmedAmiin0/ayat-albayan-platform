import type { ConsoleMessage, Locator, Page, Request, Response } from '@playwright/test';
import { expect } from '../core/fixtures';
import type { PageWatch } from './chat-diagnostics.types';

const LOUD = new Set(['error', 'warning']);

/** The dev server's client logs its socket state (lost, fallback, polling) at log or info level. */
const isLoud = (m: ConsoleMessage): boolean => LOUD.has(m.type()) || m.text().startsWith('[vite]');

const failureOf = (r: Request): string =>
  `${r.method()} ${r.url()} ${r.failure()?.errorText ?? ''}`;

/**
 * Records uncaught errors, loud console lines, requests that have not settled, and requests that
 * failed or answered 400 or more: a module that never arrived leaves no other trace once settled.
 */
export function watchPage(page: Page): PageWatch {
  const errors: string[] = [];
  const lines: string[] = [];
  const failed: string[] = [];
  const pending = new Map<Request, number>();
  const onError = (e: Error): void => void errors.push(e.message);
  const onConsole = (m: ConsoleMessage): void => {
    if (isLoud(m)) lines.push(`${m.type()}: ${m.text()}`);
  };
  const onRequest = (r: Request): void => void pending.set(r, Date.now());
  const onSettled = (r: Request): void => void pending.delete(r);
  const onFailed = (r: Request): void => {
    pending.delete(r);
    failed.push(failureOf(r));
  };
  const onResponse = (r: Response): void => {
    if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  };
  page.on('pageerror', onError);
  page.on('console', onConsole);
  page.on('request', onRequest);
  page.on('requestfinished', onSettled);
  page.on('requestfailed', onFailed);
  page.on('response', onResponse);
  const stop = (): void => {
    page.off('pageerror', onError);
    page.off('console', onConsole);
    page.off('request', onRequest);
    page.off('requestfinished', onSettled);
    page.off('requestfailed', onFailed);
    page.off('response', onResponse);
  };
  return { page, errors, console: lines, pending, failed, stop };
}

const pendingLines = (watch: PageWatch): string =>
  [...watch.pending]
    .map(([r, at]) => `${r.method()} ${r.url()} (${Date.now() - at} ms)`)
    .join('\n');

/** How far the document got: how many resources it loaded and whether the boot module was one. */
const bootOf = (page: Page): Promise<string> =>
  page
    .evaluate(() => {
      const modules = performance.getEntriesByType('resource').map((e) => e.name);
      const boot = modules.filter((name) => name.includes('/src/boot'));
      return JSON.stringify({ resources: modules.length, boot });
    })
    .catch((e: unknown) => `(no document: ${String(e)})`);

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
    `[failed requests]\n${watch.failed.join('\n')}`,
    `[boot] ${await bootOf(watch.page)}`,
  ].join('\n');
}

/**
 * CI artifacts are not always reachable, so a miss also prints what the page showed instead: its
 * URL, accessibility tree, errors, console, unsettled and failed requests and how far boot got.
 * The assertion itself is unchanged.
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
