import { describe, expect, it, vi } from 'vitest';
import { scrollIntoViewIfAble } from './scroll-into-view';

describe('scrollIntoViewIfAble', () => {
  it('scrolls with the given options', () => {
    const node = document.createElement('section');
    const scroll = vi.fn();
    node.scrollIntoView = scroll;
    scrollIntoViewIfAble(node, { block: 'center' });
    expect(scroll).toHaveBeenCalledWith({ block: 'center' });
  });

  it('does nothing on an engine without scrollIntoView (jsdom)', () => {
    expect(() =>
      scrollIntoViewIfAble(document.createElement('section'), { block: 'end' }),
    ).not.toThrow();
  });
});
