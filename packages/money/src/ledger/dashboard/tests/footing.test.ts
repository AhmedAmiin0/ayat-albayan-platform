import { describe, expect, it } from 'vitest';
import { CENTS, footLine, footMonths, WHOLE_UNITS } from '..';

const month = (m: string, [revenue, teacher_cost, expenses]: [number, number, number]) => ({
  month: m,
  revenue,
  teacher_cost,
  expenses,
});

describe('footLine', () => {
  it('derives the margin from the rounded lines, so the shown figures add up', () => {
    const line = footLine(month('2026-10', [10.6, 0.4, 0.4]), WHOLE_UNITS);
    expect(line).toMatchObject(month('2026-10', [11, 0, 0]));
    expect(line.gross_margin).toBe(11);
  });

  it('rounds to cents and keeps a negative margin', () => {
    const line = footLine(month('2026-10', [1.004, 2.006, 0.333]), CENTS);
    expect(line).toMatchObject({ revenue: 1, teacher_cost: 2.01, expenses: 0.33 });
    expect(line.gross_margin).toBe(-1.34);
  });

  it('a line without expenses gets no expenses field', () => {
    const line = footLine({ revenue: 5.5, teacher_cost: 2.4 }, WHOLE_UNITS);
    expect(line).toEqual({ revenue: 6, teacher_cost: 2, gross_margin: 4 });
  });
});

describe('footMonths', () => {
  it('totals are the sums of the shown month rows, the margin too', () => {
    const footed = footMonths(
      [
        month('2026-09', [0.6, 0, 0]),
        month('2026-10', [0.6, 0, 0]),
        month('2026-11', [0.6, 0.4, 0.4]),
      ],
      WHOLE_UNITS,
    );
    expect(footed.by_month.map((m) => m.gross_margin)).toEqual([1, 1, 1]);
    expect(footed).toMatchObject({ revenue: 3, teacher_cost: 0, expenses: 0, gross_margin: 3 });
  });

  it('cent sums stay exact where floating point would drift', () => {
    const rows = Array.from({ length: 10 }, (_, i) => month(`m${i}`, [0.1, 0.2, 0]));
    expect(footMonths(rows, CENTS)).toMatchObject({
      revenue: 1,
      teacher_cost: 2,
      gross_margin: -1,
    });
  });

  it('no months → all zero', () => {
    expect(footMonths([], CENTS)).toEqual({
      by_month: [],
      revenue: 0,
      teacher_cost: 0,
      expenses: 0,
      gross_margin: 0,
    });
  });
});
