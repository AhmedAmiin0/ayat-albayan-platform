import type { AssistantStatementView, MyEarnings as Earnings } from '@ab/money';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MyEarnings } from '@/features/sales/sales/teachers/MyEarnings/MyEarnings';
import { mockCall } from '@ab/testing/mock-call';

export const mockApi = mockCall();

export const statement = (over: Partial<AssistantStatementView>): AssistantStatementView => ({
  id: 'st1',
  assistant: { id: 'a1', name: 'الزهراء' },
  month: '2026-09-01',
  status: 'paid',
  totals: { SAR: { salary: 2000, commissions: 300, adjustments: 0, total: 2300 } },
  lines: [
    {
      kind: 'salary',
      amount: 2000,
      currency: 'SAR',
      student: null,
      reason: null,
      commission_kind: null,
    },
    {
      kind: 'commission',
      amount: 300,
      currency: 'SAR',
      student: { code: 'AB-1001', name: 'يوسف' },
      reason: null,
      commission_kind: 'first',
    },
  ],
  approved_at: '2026-10-01T09:00:00.000Z',
  paid_at: '2026-10-02T09:00:00.000Z',
  method: 'bank',
  note: null,
  has_receipt: false,
  ...over,
});

export const EARNINGS: Earnings = {
  terms: {
    assistant_id: 'a1',
    commission: { type: 'percent', value: 10, currency: null, starts_on: '2026-09-01' },
    salary: { amount: 2000, currency: 'SAR', starts_on: '2026-09-01' },
    renewal_share_percent: 50,
  },
  this_month: {
    SAR: { salary: 2000, commissions: 120, adjustments: 0, total: 2120 },
    USD: { salary: 0, commissions: 50, adjustments: 0, total: 50 },
  },
  commissions_total: { SAR: 420, USD: 50 },
  wallet: { SAR: { due: 420, paid: 0, this_month: 120 } },
  statements: [statement({})],
};

export function open(data: Earnings) {
  mockApi.onRead(() => data);
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MyEarnings />
    </QueryClientProvider>,
  );
}
