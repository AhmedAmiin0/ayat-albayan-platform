import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { SUMMARY } from '@/features/reporting/dashboard/dashboard-fixture';
import { FinanceByMonth } from './FinanceByMonth';
import { FinanceTotals } from './FinanceTotals';

// docs/65 DATA-10: whole-unit figures on screen add up, across a row and down the months.
const month = (m: string, [revenue, teacher_cost, expenses]: [number, number, number]) => ({
  month: m,
  revenue,
  teacher_cost,
  expenses,
  gross_margin: revenue - teacher_cost - expenses,
});
const MONTHS = [
  month('2026-09', [0.6, 0, 0]),
  month('2026-10', [0.6, 0, 0]),
  month('2026-11', [10.6, 0.4, 0.4]),
];

describe('finance figures add up as shown', () => {
  it('the totals are the sums of the shown month rows', () => {
    const finance = { ...SUMMARY.finance, by_month: MONTHS, revenue: 11.8, gross_margin: 11 };
    render(<FinanceTotals finance={finance} />);
    const value = (label: string) => screen.getByText(label).nextElementSibling?.textContent;
    expect(value(t.dashboard.revenue)).toContain('13');
    expect(value(t.dashboard.teacherCost)).toContain('0');
    expect(value(t.dashboard.grossMargin)).toContain('13');
  });

  it('names the cost as earned and shows what was paid of it beside it (docs/65 DATA-1)', () => {
    const finance = { ...SUMMARY.finance, by_month: MONTHS, teacher_paid: 0.4 };
    render(<FinanceTotals finance={finance} />);
    const cost = screen.getByText(t.dashboard.teacherCost).parentElement;
    const paid = t.dashboard.teacherPaid.split('{amount}')[0] ?? '';
    expect(cost?.textContent).toContain(paid);
    expect(screen.getByText(new RegExp(paid)).textContent).toContain('0');
  });

  it('nothing paid yet: the paid line says 0, it is never hidden', () => {
    const finance = { ...SUMMARY.finance, by_month: MONTHS, teacher_paid: 0 };
    render(<FinanceTotals finance={finance} />);
    const paid = t.dashboard.teacherPaid.split('{amount}')[0] ?? '';
    expect(screen.getByText(new RegExp(paid)).textContent).toMatch(/0/);
  });

  it('a month margin is its shown revenue minus its shown costs', () => {
    render(<FinanceByMonth months={MONTHS} currency="SAR" />);
    const table = screen.getByRole('table', { name: `${t.dashboard.byMonth} (SAR)` });
    const last = within(table).getAllByRole('row').at(-1);
    expect(last?.lastElementChild?.textContent).toBe('11');
  });
});
