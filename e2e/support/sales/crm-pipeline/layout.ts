import type { Page } from '@playwright/test';
import { pipelineBoardSchema, pipelineCardsPageSchema } from '@ab/shared';
import type { CutReport } from './layout.types';

// The cut-text probe of the pipeline layout spec: what a person reads must fit its box at real
// widths, since jsdom lays out nothing (the schedule's week view passed its tests with the hour
// cut off). A string, not a function: it runs in the page as written, with no bundler helpers.

const probe = (min: number) => `(() => {
  const scope = [...document.querySelectorAll('[data-page-scroll], [role="dialog"]')];
  const label = (el) => (el.textContent || '').trim().slice(0, 40);
  const hides = (s) => ['hidden', 'clip'].includes(s.overflowX) ||
    ['hidden', 'clip'].includes(s.overflowY);
  const clips = (v) => v === 'hidden' || v === 'clip';
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden';
  };
  const contains = (s) => s.overflowX !== 'visible' || s.overflowY !== 'visible';
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 &&
    (n.textContent || '').trim());
  const texts = scope.flatMap((root) => [...root.querySelectorAll('*')]
    .filter((el) => shown(el) && !el.closest('.sr-only') && ownText(el)));
  const cut = texts.filter((el) => {
    const s = getComputedStyle(el);
    return (hides(s) || s.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1;
  });
  const sliced = texts.filter((el) => {
    let box = el.parentElement;
    while (box && !contains(getComputedStyle(box))) box = box.parentElement;
    if (!box) return false;
    const s = getComputedStyle(box);
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const across = clips(s.overflowX) && (r.left < b.left - 1 || r.right > b.right + 1);
    return across || (clips(s.overflowY) && r.bottom > b.bottom + 1);
  });
  const short = scope.flatMap((root) => [...root.querySelectorAll('button, [role="tab"], a[href]')])
    .filter((el) => shown(el) && el.getBoundingClientRect().height < ${min} - 0.5)
    .map((el) => label(el) + ' (' + Math.round(el.getBoundingClientRect().height) + 'px)');
  return { cut: cut.map(label), sliced: sliced.map(label), short };
})()`;

/** Cut, sliced and short controls on screen; `minHeight` 0 skips the height check. */
export const probeCuts = (page: Page, minHeight: number) =>
  page.evaluate<CutReport>(probe(minHeight));

/** The height above the first card, for the PR's room-for-content measure. */
export async function topOfFirstCard(page: Page): Promise<number> {
  const box = await page.getByRole('article').first().boundingBox();
  return Math.round(box?.y ?? -1);
}

/**
 * The real board and list answers with every stage emptied, for the empty-stage picture: the
 * shared database always holds cards, and the mine filter shows all while nobody can assign.
 */
export async function emptyPipeline(page: Page): Promise<void> {
  await page.route(/\/crm\/pipeline(\/cards)?(\?|$)/, async (route) => {
    const res = await route.fetch();
    const raw: unknown = await res.json();
    const board = pipelineBoardSchema.safeParse(raw);
    const list = pipelineCardsPageSchema.safeParse(raw);
    const json = board.success
      ? { ...board.data, stages: board.data.stages.map((s) => ({ ...s, count: 0, cards: [] })) }
      : { ...list.data, count: 0, items: [], next_cursor: null };
    await route.fulfill({ response: res, json });
  });
}
