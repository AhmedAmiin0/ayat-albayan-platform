import type { ConsoleMessage, Frame, Locator, Page, Request, Response } from '@playwright/test';
import { expect } from '../core/fixtures';
import type { PageWatch } from './chat-diagnostics.types';

const LOUD = new Set(['error', 'warning']);

/** The dev server's client logs its socket state (lost, fallback, polling) at log or info level. */
const isLoud = (m: ConsoleMessage): boolean => LOUD.has(m.type()) || m.text().startsWith('[vite]');

/** Boot steps in order: index.html's module, the translation overrides (≤ 1.5 s), the app. */
const MILESTONES = [/\/src\/main\.tsx/, /\/i18n\/[a-z]+\/overrides/, /\/src\/boot\.tsx/];

const isMilestone = (url: string): boolean => MILESTONES.some((m) => m.test(url));

const failureOf = (r: Request): string =>
  `${r.method()} ${r.url()} ${r.failure()?.errorText ?? ''}`;

type Handlers = ReturnType<typeof handlersOf>;

function handlersOf(page: Page, watch: Omit<PageWatch, 'page' | 'stop'>) {
  const began = Date.now();
  const at = (line: string): string => `+${Date.now() - began}ms ${line}`;
  const mark = (line: string): void => void watch.timeline.push(at(line));
  return {
    error: (e: Error): void => void watch.errors.push(at(e.message)),
    console: (m: ConsoleMessage): void => {
      if (isLoud(m)) watch.console.push(at(`${m.type()}: ${m.text()}`));
    },
    request: (r: Request): void => {
      watch.pending.set(r, Date.now());
      if (isMilestone(r.url())) mark(`asked ${r.url()}`);
    },
    settled: (r: Request): void => {
      watch.pending.delete(r);
      if (isMilestone(r.url())) mark(`answered ${r.url()}`);
    },
    failed: (r: Request): void => {
      watch.pending.delete(r);
      watch.failed.push(at(failureOf(r)));
    },
    response: (r: Response): void => {
      if (r.status() >= 400) watch.failed.push(at(`${r.status()} ${r.url()}`));
    },
    navigated: (f: Frame): void => {
      if (f === page.mainFrame()) mark(`navigated ${f.url()}`);
    },
    ready: (): void => mark('domcontentloaded'),
    load: (): void => mark('load'),
    crash: (): void => mark('crash'),
  };
}

function bind(page: Page, h: Handlers, on: boolean): void {
  const method = on ? page.on.bind(page) : page.off.bind(page);
  method('pageerror', h.error);
  method('console', h.console);
  method('request', h.request);
  method('requestfinished', h.settled);
  method('requestfailed', h.failed);
  method('response', h.response);
  method('framenavigated', h.navigated);
  method('domcontentloaded', h.ready);
  method('load', h.load);
  method('crash', h.crash);
}

/**
 * Records uncaught errors, loud console lines, requests that have not settled, requests that
 * failed or answered 400 or more, and the main frame's navigations and load events, each with its
 * time since the watch began: the order tells a reload from a dropped dev server socket.
 */
export function watchPage(page: Page): PageWatch {
  const watch: Omit<PageWatch, 'page' | 'stop'> = {
    errors: [],
    console: [],
    failed: [],
    timeline: [],
    pending: new Map(),
  };
  const h = handlersOf(page, watch);
  bind(page, h, true);
  return { page, ...watch, stop: () => bind(page, h, false) };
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
    `[timeline]\n${watch.timeline.join('\n')}`,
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
