import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { PAYOUT } from '@/features/finance/subscriptions/money-fixture';
import { PayoutsPage } from '@/features/finance/payouts/list/PayoutsPage/PayoutsPage';
import { mockCall } from '@ab/testing/mock-call';

export const mockApi = mockCall();

const SUMMARY = {
  currency: 'EGP',
  rows: [
    {
      teacher: { id: 't1', display_name_ar: 'أبرار' },
      sessions: 3,
      earned: 210,
      paid: 70,
      owed: 140,
      unpaid_sessions: 2,
      oldest_unpaid_at: '2026-09-02T15:00:00Z',
    },
  ],
  totals: { earned: 210, paid: 70, owed: 140, teachers_owed: 1 },
};

export function renderPage(rows = [PAYOUT]) {
  mockApi.onRead(async ({ path }) => (path === '/teacher-earnings/summary' ? SUMMARY : rows));
  const onMonth = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PayoutsPage month="2026-09" onMonth={onMonth} />
    </QueryClientProvider>,
  );
  return { onMonth };
}
