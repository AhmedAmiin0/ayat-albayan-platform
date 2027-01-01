import type { Locator, Page } from '@playwright/test';
import { ar, expect } from '../core/fixtures';
import { setSetting } from '../core/messages';

// Every selector of the lesson books (docs/74): the library page, the room's book stage and the
// report form's page lines, so a renamed hook changes here only.

const BOOKS_SETTING = 'classroom_books_enabled';
export const BOOK_PAGES = 3;
const L = ar.bookLibrary;

/** The admin switch of the room's books (settings row, read fresh in e2e: SETTINGS_CACHE_MS=0). */
export async function setBooksEnabled(on: boolean): Promise<void> {
  await setSetting(BOOKS_SETTING, on);
}

/** The lesson library page: its list, one book's row and the upload and assign dialogs. */
export function library(page: Page) {
  const list = page.getByRole('list', { name: L.listLabel });
  const row = (title: string): Locator =>
    list.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title }) });
  const upload = page.getByRole('dialog', { name: L.uploadDialog.title });
  return {
    list,
    row,
    upload,
    uploadButton: page.getByRole('button', { name: L.upload }).first(),
    file: upload.getByLabel(L.uploadDialog.pick),
    title: upload.getByLabel(L.uploadDialog.titleLabel),
    send: upload.getByRole('button', { name: L.uploadDialog.submit }),
    assign: (title: string): Locator =>
      page.getByRole('dialog', { name: L.assignDialog.title.replace('{title}', title) }),
    toggle: (title: string): Locator =>
      page.getByRole('switch', { name: L.switch.label.replace('{title}', title) }),
  };
}

/** The room's book stage, tools and marks (web-kit classroom/room/books). */
export function bookRoom(page: Page) {
  const id = (name: string): Locator => page.getByTestId(name);
  return {
    button: id('books-button'),
    /** Hides what is on the stage for everyone, or shows it again (docs/82 §4). */
    toggle: id('stage-toggle'),
    sheet: id('books-sheet-list'),
    pick: (title: string): Locator => id('books-sheet-list').getByRole('button', { name: title }),
    stage: id('book-stage'),
    image: id('book-page-image'),
    layer: id('book-page-layer'),
    rings: id('book-ring'),
    ring: (kind: string): Locator => page.locator(`[data-testid="book-ring"][data-kind="${kind}"]`),
    tool: (tool: string): Locator => id(`book-tool-${tool}`),
    next: id('book-next'),
    prev: id('book-prev'),
    marks: id('book-marks'),
    saveMarks: id('book-save-marks'),
  };
}

/** The report form's book page lines (PageMarksCard), each removable. */
export function reportPageLines(page: Page) {
  const card = page.getByTestId('report-page-marks');
  const line = (bookId: string, pageNo: number): Locator =>
    card.locator(`[data-testid="report-page-line"][data-key="${bookId}:${pageNo}"]`);
  return {
    card,
    lines: card.getByTestId('report-page-line'),
    line,
    remove: (bookId: string, pageNo: number): Locator =>
      line(bookId, pageNo).getByTestId('report-page-line-remove'),
  };
}

const PAGES_CALL = /\/(?:lessons|meetings)\/[^/]+\/books\/[^/]+\/pages$/;
const pagesLog = new WeakMap<Page, string[]>();
const isPagesCall = (url: string): boolean => PAGES_CALL.test(new URL(url).pathname);
const note = (page: Page, line: string): void => {
  pagesLog.set(page, [...(pagesLog.get(page) ?? []), line].slice(-6));
};

/** Keeps the room's pages calls (sent, failed, answered), so a page that never shows says why. */
export function watchBookPages(page: Page): void {
  const context = page.context();
  context.on('request', (req) => {
    if (isPagesCall(req.url())) note(page, `sent ${req.method()}`);
  });
  context.on('requestfailed', (req) => {
    if (isPagesCall(req.url())) note(page, `failed ${req.failure()?.errorText ?? ''}`);
  });
  context.on('response', (res) => {
    if (!isPagesCall(res.url())) return;
    void res.text().then(
      (body) => note(page, `${res.status()} ${body.slice(0, 200)}`),
      () => note(page, `${res.status()} (no body)`),
    );
  });
  page.on('console', (m) => {
    if (m.type() === 'error') note(page, `console ${m.text().slice(0, 200)}`);
  });
}

/** The shared book page on `page`, on `pageNo`, its image decoded. */
export async function expectBookPage(page: Page, pageNo: number): Promise<void> {
  const ui = bookRoom(page);
  await expect(ui.stage).toHaveAttribute('data-page', String(pageNo), { timeout: 20_000 });
  const why = () => `pages calls: ${(pagesLog.get(page) ?? ['none seen']).join(' | ')}`;
  await expect(ui.image, { message: why() })
    .toBeVisible({ timeout: 15_000 })
    .catch(async () => {
      const shown = (await ui.stage.innerText()).replace(/\s+/g, ' ').slice(0, 300);
      throw new Error(`book page ${pageNo} has no image; stage: ${shown}; ${why()}`);
    });
  const decoded = () => ui.image.evaluate((img) => Number(Reflect.get(img, 'naturalWidth')));
  const src = await ui.image.getAttribute('src');
  await expect
    .poll(decoded, { timeout: 15_000, message: `image ${src ?? ''} never decoded; ${why()}` })
    .toBeGreaterThan(0);
}

/** The leader taps the page at (x, y) in page units, with the kind tool picked. */
export async function tapBookPage(
  page: Page,
  input: { tool: string; x: number; y: number },
): Promise<void> {
  const ui = bookRoom(page);
  await ui.tool(input.tool).click();
  const box = await ui.layer.boundingBox();
  if (!box) throw new Error('book page layer not laid out');
  await ui.layer.click({ position: { x: box.width * input.x, y: box.height * input.y } });
}
