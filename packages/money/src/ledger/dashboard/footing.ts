import type { FootedLine, FootedMonths, MoneyLine } from './dashboard.types';

// Finance figures are rounded once, line by line; every margin and total is then a difference or
// a sum of those rounded lines, so what is shown adds up (docs/65 DATA-10). Sums run in whole
// steps (cents or units), never on floats.

/** Steps per currency unit: the API keeps cents, a screen shows whole units. */
export const CENTS = 100;
export const WHOLE_UNITS = 1;

const steps = (value: number, scale: number): number => Math.round(value * scale);

export function footLine<T extends MoneyLine>(line: T, scale: number): FootedLine<T> {
  const revenue = steps(line.revenue, scale);
  const cost = steps(line.teacher_cost, scale);
  const expenses = steps(line.expenses ?? 0, scale);
  const footed = {
    ...line,
    revenue: revenue / scale,
    teacher_cost: cost / scale,
    gross_margin: (revenue - cost - expenses) / scale,
  };
  return line.expenses === undefined ? footed : { ...footed, expenses: expenses / scale };
}

export function footMonths<T extends MoneyLine>(
  rows: readonly T[],
  scale: number,
): FootedMonths<T> {
  const by_month = rows.map((row) => footLine(row, scale));
  const total = (pick: (row: FootedLine<T>) => number): number =>
    by_month.reduce((sum, row) => sum + steps(pick(row), scale), 0) / scale;
  return {
    by_month,
    revenue: total((row) => row.revenue),
    teacher_cost: total((row) => row.teacher_cost),
    expenses: total((row) => row.expenses ?? 0),
    gross_margin: total((row) => row.gross_margin),
  };
}
