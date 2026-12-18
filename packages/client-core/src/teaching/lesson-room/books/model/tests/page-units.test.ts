import { describe, expect, it } from 'vitest';
import { toPageUnits, toScreen } from '../page-units';

const SCREENS = [
  { w: 320, h: 452 },
  { w: 768, h: 1086 },
  { w: 1280, h: 1810 },
];
const TAPS = [
  { x: 0, y: 0 },
  { x: 0.5, y: 0.5 },
  { x: 0.3333, y: 0.9999 },
  { x: 1, y: 1 },
];

describe('page units', () => {
  it.each(SCREENS)('round-trips a tap on a %j page within half a pixel', (box) => {
    TAPS.forEach((unit) => {
      const px = toScreen(unit, box);
      const back = toScreen(toPageUnits(px, box), box);
      expect(Math.abs(back.x - px.x)).toBeLessThan(0.5);
      expect(Math.abs(back.y - px.y)).toBeLessThan(0.5);
    });
  });

  it('lands on the same spot of the page on two screen sizes', () => {
    const [small, , large] = SCREENS;
    if (!small || !large) throw new Error('screens');
    const unit = toPageUnits({ x: 80, y: 113 }, small);
    expect(toScreen(unit, large)).toEqual({ x: 320, y: 452.5 });
  });

  it('rounds to four decimals and keeps a tap off the edge on the page', () => {
    expect(toPageUnits({ x: 100, y: 100 }, { w: 300, h: 700 })).toEqual({ x: 0.3333, y: 0.1429 });
    expect(toPageUnits({ x: -4, y: 900 }, { w: 300, h: 700 })).toEqual({ x: 0, y: 1 });
  });
});
