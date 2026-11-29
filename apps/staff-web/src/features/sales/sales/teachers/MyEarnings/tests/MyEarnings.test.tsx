import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { EARNINGS } from './my-earnings-data.fixture';
import { mockApi, open } from './my-earnings.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('read'));

describe('MyEarnings «الكشوف» of «محفظتي»', () => {
  it('shows my terms: the monthly salary and the percent commission with its start', async () => {
    open(EARNINGS);
    expect(
      await screen.findByRole('heading', { name: t.assistantPortal.earnings.terms }),
    ).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/sales/me/earnings' });
    const salary = screen
      .getByText(`${t.assistantPortal.earnings.salary}:`, { exact: false })
      .closest('p');
    expect(salary?.textContent).toContain('2,000');
    expect(
      screen.getByText(t.assistantPortal.earnings.commissionPercent.replace('{value}', '10')),
    ).toBeTruthy();
  });

  it('a fixed commission shows its amount in its own currency', async () => {
    open({
      ...EARNINGS,
      terms: {
        assistant_id: 'a1',
        commission: { type: 'fixed', value: 75, currency: 'USD', starts_on: '2026-09-01' },
        salary: { amount: 2000, currency: 'SAR', starts_on: '2026-09-01' },
        renewal_share_percent: 50,
      },
    });
    const fixed = t.assistantPortal.earnings.commissionFixed.replace(
      '{amount}',
      `75 ${t.pricing.currencies.USD}`,
    );
    expect(await screen.findByText(fixed)).toBeTruthy();
  });

  it('this month is one block per currency; amounts are never summed across currencies', async () => {
    open(EARNINGS);
    const list = await screen.findByRole('list', { name: t.assistantPortal.earnings.thisMonth });
    const blocks = within(list).getAllByRole('listitem');
    expect(blocks.map((b) => b.getAttribute('data-currency'))).toEqual(['SAR', 'USD']);
    expect(within(blocks[0] as HTMLElement).getByText('2,120')).toBeTruthy();
    expect(within(blocks[1] as HTMLElement).getAllByText('50')).toHaveLength(2); // its commissions and its total
    expect(screen.queryByText('2,170')).toBeNull();
    expect(screen.queryByText('470')).toBeNull();
  });

  it('no commissions total any more: the balance and the commissions are «العمولات» (MyWallet)', async () => {
    open(EARNINGS);
    await screen.findByRole('heading', { name: t.assistantPortal.earnings.thisMonth });
    expect(screen.queryByText(new RegExp(t.assistantPortal.earnings.commissionsTotal))).toBeNull();
    expect(screen.queryByText('420')).toBeNull();
  });
});
