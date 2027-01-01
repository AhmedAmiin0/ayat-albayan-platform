import type { Locator, Page } from '@playwright/test';
import { mushaf } from './mushaf';

// One gesture across the words of a shared page (docs/82 §5), as a mouse and as a finger.

interface Spot {
  x: number;
  y: number;
}

async function middleOf(word: Locator): Promise<Spot> {
  await word.scrollIntoViewIfNeeded();
  const box = await word.boundingBox();
  if (!box) throw new Error('word not laid out');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

const STEPS = 8;

/** The primary mouse button held from the first word to the last one of the same line. */
export async function mouseSlide(page: Page, words: { from: Locator; to: Locator }): Promise<void> {
  const [from, to] = [await middleOf(words.from), await middleOf(words.to)];
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: STEPS });
  await page.mouse.up();
}

/** A word clicked, pressed again at once and left with the button held, as many touchpads do. */
export async function tapThenDrag(
  page: Page,
  words: { from: Locator; to: Locator },
): Promise<void> {
  const [from, to] = [await middleOf(words.from), await middleOf(words.to)];
  await page.mouse.move(from.x, from.y);
  // Sent together: a wait for the click's own work could outlast the time a touchpad takes.
  await Promise.all([page.mouse.down(), page.mouse.up(), page.mouse.down()]);
  await page.mouse.move(to.x, to.y, { steps: STEPS });
  await page.mouse.up();
}

const PULL_PX = 140;

/** A word pressed by mistake, and the mouse pulled straight down off it. */
export async function pullDown(page: Page, word: Locator): Promise<void> {
  const from = await middleOf(word);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + PULL_PX, { steps: STEPS });
  await page.mouse.up();
}

/** One finger from a spot to another (CDP touch events, so the browser's own scrolling applies). */
async function fingerAcross(page: Page, { from, to }: { from: Spot; to: Spot }): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: Spot[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [from]);
  for (let i = 1; i <= STEPS; i += 1) {
    const part = i / STEPS;
    const at = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
    await touch('touchMove', [at]);
  }
  await touch('touchEnd', []);
}

/** The slide with a finger. */
export async function touchSlide(page: Page, words: { from: Locator; to: Locator }): Promise<void> {
  await fingerAcross(page, { from: await middleOf(words.from), to: await middleOf(words.to) });
}

const SCROLL_PX = 160;

/** A finger on a word that scrolls the page, a little askew as a thumb goes. */
export async function touchScroll(page: Page, word: Locator): Promise<void> {
  const from = await middleOf(word);
  await fingerAcross(page, { from, to: { x: from.x - SCROLL_PX / 4, y: from.y - SCROLL_PX } });
}

/** The keys of the words on each printed line, top to bottom, in reading order. */
export async function wordLines(page: Page): Promise<string[][]> {
  const lines = new Map<number, string[]>();
  for (const word of await mushaf(page).words.all()) {
    const [box, key] = [await word.boundingBox(), await word.getAttribute('data-key')];
    if (!box || key === null) throw new Error('word not laid out');
    const y = Math.round(box.y);
    lines.set(y, [...(lines.get(y) ?? []), key]);
  }
  return [...lines.values()];
}
