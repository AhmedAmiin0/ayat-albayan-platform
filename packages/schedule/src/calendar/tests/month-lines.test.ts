import { describe, expect, it } from 'vitest';
import { dayLines, rowsThatFit } from '../month-lines';
import { riyadhItems } from '../testing/timed-item.builder';

const ids = (items: { id: string }[]) => items.map((i) => i.id);

describe('dayLines', () => {
  const day = riyadhItems('2026-12-24', [
    ['18:00', 30],
    ['09:00', 30],
    ['12:00', 30],
    ['20:00', 30],
  ]);

  it('all lines when they fit, by start', () => {
    const lines = dayLines(day, 4);
    expect([ids(lines.lines), lines.more, lines.total]).toEqual([['l2', 'l3', 'l1', 'l4'], 0, 4]);
  });

  it('one row less and «+n» when they do not', () => {
    const lines = dayLines(day, 3);
    expect([ids(lines.lines), lines.more]).toEqual([['l2', 'l3'], 2]);
  });

  it('an empty day and a cell with no rows', () => {
    expect(dayLines([], 3)).toEqual({ lines: [], more: 0, total: 0 });
    expect(dayLines(day, 0)).toEqual({ lines: [], more: 4, total: 4 });
  });

  it('keeps the order it was given for lessons at the same time', () => {
    const same = riyadhItems('2026-12-24', [
      ['09:00', 30],
      ['09:00', 30],
    ]);
    expect(ids(dayLines(same, 3).lines)).toEqual(['l1', 'l2']);
  });
});

describe('rowsThatFit', () => {
  const base = { head: 20, row: 16, min: 1, max: 4 };

  it('fills the cell under its head', () => {
    expect(rowsThatFit({ ...base, height: 70 })).toBe(3);
  });

  it('stays between min and max', () => {
    expect(rowsThatFit({ ...base, height: 10 })).toBe(1);
    expect(rowsThatFit({ ...base, height: 400 })).toBe(4);
  });

  it('a row of no height counts as one point', () => {
    expect(rowsThatFit({ ...base, height: 22, row: 0 })).toBe(2);
  });
});
