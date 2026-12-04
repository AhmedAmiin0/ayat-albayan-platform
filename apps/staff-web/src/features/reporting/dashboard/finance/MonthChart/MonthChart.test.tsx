import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { SUMMARY } from '@/features/reporting/dashboard/dashboard-fixture';
import { MonthChart } from './MonthChart';

const title = `${t.dashboard.byMonth} (SAR)`;
const months = SUMMARY.finance.by_month;

describe('money by month as month columns', () => {
  it('draws the three measures per month with the margin as a line', () => {
    const { container } = render(<MonthChart months={months} currency="SAR" />);
    expect(screen.getByRole('img', { name: title })).toBeTruthy();
    const cols = [...container.querySelectorAll('[data-month="2026-09"] [data-column]')];
    expect(cols.map((c) => c.getAttribute('data-column'))).toEqual([
      'revenue',
      'teacher_cost',
      'expenses',
    ]);
    expect(screen.getAllByText(t.dashboard.grossMargin).length).toBeGreaterThan(0);
  });

  it('puts the oldest month first, whatever order the api sends', () => {
    const { container } = render(<MonthChart months={[...months].reverse()} currency="SAR" />);
    const keys = [...container.querySelectorAll('[data-month]')].map((m) =>
      m.getAttribute('data-month'),
    );
    expect(keys).toEqual(['2026-09', '2026-10']);
  });

  it('shows the same whole-unit numbers as a table, the margin signed', () => {
    render(<MonthChart months={months} currency="SAR" />);
    fireEvent.click(screen.getByRole('button', { name: t.dashboard.chartView.table }));
    const table = screen.getByRole('table', { name: title });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(rows[1]?.textContent).toContain('1,439');
    expect(rows[1]?.textContent).toContain('-1,294');
    expect(rows[2]?.textContent).toContain('-6');
  });

  it('no months: the chart and the table stay empty, not broken', () => {
    render(<MonthChart months={[]} currency="SAR" />);
    expect(screen.getByRole('img', { name: title })).toBeTruthy();
    expect(screen.getByRole('table', { name: title })).toBeTruthy();
  });
});
