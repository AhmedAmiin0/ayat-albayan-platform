import { expect, type Page } from '@playwright/test';
import { probeScroll } from './scroll-probe';

/** The window sizes every staff view is probed at. */
export const SIZES = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
] as const;

/** The two-pane chats (docs/66 §1 exceptions): a list pane and a log may both scroll. */
const PANES = ['/admin/inbox', '/admin/leads', '/teacher/inbox', '/teacher/messages'];

/** The scrollers a view may show: none inside the frame on a phone, one at a desktop width. */
const allowedAt = (path: string, phone: boolean) => {
  const panes = PANES.includes(path) ? 1 : 0;
  return { inner: phone ? panes * 2 : 1 + panes };
};

/** One vertical scroll area at most (docs/66 §1), and nothing sideways. */
export async function expectOneScroller(page: Page, at: string, path: string) {
  const p = await probeScroll(page);
  const phone = page.viewportSize()?.width === 390;
  const scrollers = p.inner.length + (p.frame && !phone ? 1 : 0);
  const allowed = allowedAt(path, phone).inner;
  const frameNote = p.frame ? `; frame +${p.frameOver}px: ${p.below.join(', ')}` : '';
  expect.soft(scrollers, `${at}: ${p.inner.join(', ')}${frameNote}`).toBeLessThanOrEqual(allowed);
  expect.soft(p.nested, `${at}: a scroller inside a scroller`).toEqual([]);
  expect.soft(p.tableBoxes, `${at}: table boxes`).toBeLessThanOrEqual(1);
  expect.soft(p.sideways.frame, `${at}: the frame scrolls sideways`).toBeLessThanOrEqual(0);
  expect.soft(p.sideways.document, `${at}: the document scrolls sideways`).toBeLessThanOrEqual(0);
}
