import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { EARNINGS, statement } from './my-earnings-data.fixture';
import { mockApi, open } from './my-earnings.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('read'));

describe('MyEarnings «الكشوف» of «محفظتي»', () => {
  it('lists my statements with status, per-currency totals and lines', async () => {
    open(EARNINGS);
    const month = await screen.findByRole('heading', { level: 3 });
    expect(month.textContent).toMatch(/2026/);
    expect(screen.getByText(t.enums.payoutStatus.paid)).toBeTruthy();
    const totals = screen.getAllByRole('list', { name: month.textContent })[0] as HTMLElement;
    expect(within(totals).getByText('2,300')).toBeTruthy();
    expect(
      screen.getByText(t.assistantPortal.earnings.line.commission.replace('{student}', 'يوسف')),
    ).toBeTruthy();
  });

  it('a negative adjustment (a reversal) shows its reason and its sign', async () => {
    open({
      ...EARNINGS,
      statements: [
        statement({
          status: 'draft',
          paid_at: null,
          approved_at: null,
          lines: [
            {
              kind: 'adjustment',
              amount: -300,
              currency: 'SAR',
              student: null,
              reason: 'إلغاء دفعة',
              commission_kind: null,
            },
          ],
          totals: { SAR: { salary: 0, commissions: 0, adjustments: -300, total: -300 } },
        }),
      ],
    });
    expect(
      await screen.findByText(
        t.assistantPortal.earnings.line.adjustment.replace('{reason}', 'إلغاء دفعة'),
      ),
    ).toBeTruthy();
    expect(screen.getAllByText('-300').length).toBeGreaterThan(0);
  });

  it('empty states: no terms yet, no statements yet', async () => {
    open({
      ...EARNINGS,
      terms: null,
      this_month: {},
      commissions_total: {},
      wallet: {},
      statements: [],
    });
    expect(await screen.findByText(t.assistantPortal.earnings.noTerms)).toBeTruthy();
    expect(screen.getByText(t.assistantPortal.earnings.statementsEmpty)).toBeTruthy();
    expect(screen.getByText(t.assistantPortal.earnings.statementsEmptyHint)).toBeTruthy();
  });

  it('is read-only: no action buttons', async () => {
    open(EARNINGS);
    await screen.findByText(t.enums.payoutStatus.paid);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});
