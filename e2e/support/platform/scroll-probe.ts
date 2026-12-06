import type { Page } from '@playwright/test';
import type { ScrollProbe } from './scroll-probe.types';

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
  const box = frame ? frame.getBoundingClientRect() : { bottom: 0 };
  const insideScroller = (el) => inner.some((s) => s !== el && s.contains(el));
  const pastFrame = frame
    ? [...frame.querySelectorAll('*')].filter(
        (el) => el.getBoundingClientRect().bottom > box.bottom + 1 && !insideScroller(el),
      )
    : [];
  const below = pastFrame
    .filter((el) => !pastFrame.some((other) => other !== el && el.contains(other)))
    .slice(0, 3)
    .map((el) => label(el) + ' +' + Math.round(el.getBoundingClientRect().bottom - box.bottom));
  return {
    inner: inner.map(label),
    frameOver: frame ? frame.scrollHeight - frame.clientHeight : 0,
    below,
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
