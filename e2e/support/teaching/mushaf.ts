import type { Locator, Page } from '@playwright/test';
import { expect } from '../core/fixtures';
import { setSetting } from '../core/messages';

// Every selector of the shared Quran page (docs/73): the data-testid contract of the web room, so a
// renamed hook changes here only. The probe and the room helpers build on these strings.

export const MUSHAF_SETTING = 'classroom_mushaf_enabled';

export const TOOLS = ['mistake', 'tajweed', 'note', 'shade', 'erase', 'point'] as const;
export type Tool = (typeof TOOLS)[number];

export const SEL = {
  share: '[data-testid="mushaf-share"]',
  stage: '[data-testid="mushaf-stage"]',
  word: '[data-testid="mushaf-word"]',
  anyTool: '[data-testid^="mushaf-tool-"]',
} as const;

/** CSS for one word by its `surah:ayah:word` key. */
export const wordSel = (key: string): string => `${SEL.word}[data-key="${key}"]`;

/** CSS for the page turn buttons. */
export const turnSel = (dir: 'next' | 'prev'): string => `[data-testid="mushaf-${dir}"]`;

/** The report form's list of saved word marks (owned by the report form, not the room). */
export const REPORT = {
  list: 'report-word-marks',
  item: 'report-word-mark',
  remove: 'report-word-mark-remove',
} as const;

export function mushaf(page: Page) {
  const id = (name: string): Locator => page.getByTestId(name);
  return {
    share: id('mushaf-share'),
    stage: id('mushaf-stage'),
    words: id('mushaf-word'),
    word: (key: string): Locator => page.locator(wordSel(key)),
    marked: page.locator(`${SEL.word}[data-mark]`),
    pointed: (who: 'teacher' | 'me' | 'other'): Locator =>
      page.locator(`${SEL.word}[data-pointed="${who}"]`),
    ayahEnd: (ayah: number): Locator =>
      page.locator(`[data-testid="mushaf-ayah-end"][data-ayah="${ayah}"]`),
    prev: id('mushaf-prev'),
    next: id('mushaf-next'),
    surah: id('mushaf-surah'),
    tool: (tool: Tool): Locator => id(`mushaf-tool-${tool}`),
    anyTool: page.locator(SEL.anyTool),
    permStudent: id('mushaf-perm-student'),
    follow: id('mushaf-follow'),
    followMe: id('mushaf-follow-me'),
    marks: id('mushaf-marks'),
    saveMarks: id('mushaf-save-marks'),
    watchStatus: id('mushaf-watch-status'),
  };
}

/** The admin switch (settings row, read fresh by the API in e2e: SETTINGS_CACHE_MS=0). */
export async function setMushafEnabled(on: boolean): Promise<void> {
  await setSetting(MUSHAF_SETTING, on);
}

/** The shared page is drawn on `page` (text and font), on `pageNo` when given. */
export async function expectStageReady(page: Page, pageNo?: number): Promise<void> {
  const stage = mushaf(page).stage;
  await expect(stage).toHaveAttribute('data-ready', 'true', { timeout: 20_000 });
  if (pageNo !== undefined) await expect(stage).toHaveAttribute('data-page', String(pageNo));
}

/** The current page number shown on `page`. */
export async function stagePage(page: Page): Promise<number> {
  return Number(await mushaf(page).stage.getAttribute('data-page'));
}

/** Teacher: pick a tool, then tap each word (a plain click: the words are tappable spans). */
export async function markWords(page: Page, input: { tool: Tool; keys: string[] }): Promise<void> {
  await mushaf(page).tool(input.tool).click();
  for (const key of input.keys) await mushaf(page).word(key).click();
}

/** Turns the shared page and waits until it is drawn. */
export async function turn(page: Page, dir: 'next' | 'prev'): Promise<number> {
  const before = await stagePage(page);
  await mushaf(page)[dir].click();
  const after = before + (dir === 'next' ? 1 : -1);
  await expectStageReady(page, after);
  return after;
}
