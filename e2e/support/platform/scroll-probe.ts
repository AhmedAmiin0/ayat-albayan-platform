import type { Page } from '@playwright/test';

/** What one staff view scrolls (docs/66 §1): inner scrollers, nesting, the frame, table boxes. */
export interface ScrollProbe {
  /** Overflowing vertical scrollers under the frame, outside a dialog: a short label each. */
  inner: string[];
  /** Inner scrollers that sit inside another scroller under the frame. */
  nested: string[];
  frame: boolean;
  tableBoxes: number;
  sideways: { frame: number; document: number };
}

// A string, not a function: the probe runs in the page as written, with no bundler helpers.
const PROBE = `(() => {
  const frame = document.querySelector('[data-page-scroll]');
  const scrolls = (el) => {
    const y = getComputedStyle(el).overflowY;
    return (y === 'auto' || y === 'scroll') && el.scrollHeight > el.clientHeight + 1;
  };
  const label = (el) =>
    el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
    (el.getAttribute('aria-label') ? '[' + el.getAttribute('aria-label') + ']' : '') +
    '.' + String(el.className).split(/\\s+/).slice(0, 4).join('.');
  const inner = frame
    ? [...frame.querySelectorAll('*')].filter((el) => !el.closest('[role=dialog]') && scrolls(el))
    : [];
  const hasScrollingAncestor = (el) => {
    for (let up = el.parentElement; up && up !== frame; up = up.parentElement) {
      if (scrolls(up)) return true;
    }
    return false;
  };
  return {
    inner: inner.map(label),
    nested: inner.filter(hasScrollingAncestor).map(label),
    frame: frame ? frame.scrollHeight > frame.clientHeight + 1 : false,
    tableBoxes: document.querySelectorAll('[data-table-box]').length,
    sideways: {
      frame: frame ? frame.scrollWidth - frame.clientWidth : 0,
      document: document.scrollingElement.scrollWidth - window.innerWidth,
    },
  };
})()`;

export const probeScroll = (page: Page) => page.evaluate<ScrollProbe>(PROBE);
