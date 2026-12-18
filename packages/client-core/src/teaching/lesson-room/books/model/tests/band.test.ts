import { describe, expect, it } from 'vitest';
import { bandOf, hasWidth } from '../band';

describe('bandOf: a drag on the page as a band (docs/78 Part 1)', () => {
  it('a right-to-left upward drag still gives a positive width and height', () => {
    expect(bandOf({ x: 0.8, y: 0.6 }, { x: 0.2, y: 0.3 }, 0.03)).toEqual({
      x: 0.2,
      y: 0.3,
      w: 0.6,
      h: 0.3,
    });
  });

  it("a flat drag is one row tall, centred on the start's row", () => {
    expect(bandOf({ x: 0.7, y: 0.5 }, { x: 0.1, y: 0.505 }, 0.04)).toEqual({
      x: 0.1,
      y: 0.48,
      w: 0.6,
      h: 0.04,
    });
  });

  it('is never thinner than 0.02', () => {
    expect(bandOf({ x: 0.1, y: 0.5 }, { x: 0.3, y: 0.5 }, 0.01).h).toBe(0.02);
  });

  it('stays on the page past the right and bottom edges', () => {
    expect(bandOf({ x: 0.9, y: 0.99 }, { x: 1.2, y: 0.99 }, 0.04)).toEqual({
      x: 0.9,
      y: 0.96,
      w: 0.1,
      h: 0.04,
    });
    const left = bandOf({ x: 0.2, y: 0.01 }, { x: -0.3, y: 0.01 }, 0.04);
    expect(left).toEqual({ x: 0, y: 0, w: 0.2, h: 0.04 });
  });

  it('rounds to four places without crossing the edge', () => {
    const b = bandOf({ x: 0.33335, y: 0.1 }, { x: 1, y: 0.1 }, 0.04);
    expect(b.x + b.w).toBeLessThanOrEqual(1);
    expect(String(b.w).length).toBeLessThanOrEqual(6);
  });

  it('a tap without a sideways move draws nothing', () => {
    expect(hasWidth(bandOf({ x: 0.4, y: 0.4 }, { x: 0.4, y: 0.6 }, 0.04))).toBe(false);
    expect(hasWidth(bandOf({ x: 0.4, y: 0.4 }, { x: 0.45, y: 0.4 }, 0.04))).toBe(true);
  });
});
