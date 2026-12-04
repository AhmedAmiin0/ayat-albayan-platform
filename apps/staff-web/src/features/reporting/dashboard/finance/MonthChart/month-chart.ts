import { footMonths, WHOLE_UNITS, type MonthFinance } from '@ab/money';
import { t, tableOf } from '@ab/web-kit';
import { amount, monthLabel } from '@/features/reporting/dashboard/shared/format';

const MEASURES = [
  { key: 'revenue', label: t.dashboard.revenue },
  { key: 'teacher_cost', label: t.dashboard.teacherCost },
  { key: 'expenses', label: t.dashboard.expenses },
] as const;

const byMonth = (a: MonthFinance, b: MonthFinance) => a.month.localeCompare(b.month);

/**
 * Whole-unit months, oldest first, with the margin taken from the shown amounts so each row adds
 * up (docs/65 DATA-10); the three measures are columns on one scale, the margin is the line.
 */
export function monthFigure(months: readonly MonthFinance[]) {
  const shown = [...footMonths(months, WHOLE_UNITS).by_month].sort(byMonth);
  const cols = shown.map((m) => ({ key: m.month, label: monthLabel(m.month) }));
  const series = MEASURES.map((x) => ({ ...x, values: shown.map((m) => m[x.key]) }));
  const line = {
    key: 'gross_margin',
    label: t.dashboard.grossMargin,
    values: shown.map((m) => m.gross_margin),
  };
  const table = tableOf({
    head: t.dashboard.month,
    rows: cols,
    series: [...series, line],
    format: amount,
  });
  return { months: cols, series, line, table };
}
