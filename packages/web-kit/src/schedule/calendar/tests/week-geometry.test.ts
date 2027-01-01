import { describe, expect, it } from 'vitest';
import { blockBox, hourMarks, minuteTop } from '@ab/web-kit/schedule/calendar/week-geometry';

const HOURS = { from: 16, to: 20 };

describe('week geometry', () => {
  it('lists the whole hours of the axis', () => {
    expect(hourMarks(HOURS)).toEqual([16, 17, 18, 19]);
    expect(hourMarks({ from: 9, to: 9 })).toEqual([]);
  });

  it('places a minute as a share of the axis, kept inside it', () => {
    expect(minuteTop(17 * 60, HOURS)).toBe(25);
    expect(minuteTop(10 * 60, HOURS)).toBe(0);
    expect(minuteTop(23 * 60, HOURS)).toBe(100);
  });

  it('places a block by its time and its column from the inline start', () => {
    const box = blockBox({ start: 17 * 60, end: 18 * 60, column: 1, columns: 3 }, HOURS);
    expect(box).toEqual({
      top: '25%',
      height: '25%',
      insetInlineStart: `${100 / 3}%`,
      width: `${100 / 3}%`,
    });
  });

  it('cuts a block that runs past the axis', () => {
    const box = blockBox({ start: 19 * 60, end: 22 * 60, column: 0, columns: 1 }, HOURS);
    expect(box.top).toBe('75%');
    expect(box.height).toBe('25%');
  });
});
