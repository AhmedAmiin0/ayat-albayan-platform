import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { PAYOUT } from '@/features/finance/subscriptions/money-fixture';
import { PayoutsPage, type PayoutsTab } from '@/features/finance/payouts/list/PayoutsPage';
import { mockCall } from '@ab/testing/mock-call';
import { SUMMARY } from './payouts-page-data.fixture';

export const mockApi = mockCall();

export function renderPage(rows = [PAYOUT], tab: PayoutsTab = 'month') {
  mockApi.onRead(async ({ path }) => (path === '/teacher-earnings/summary' ? SUMMARY : rows));
  const onMonth = vi.fn();
  const onTab = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PayoutsPage month="2026-09" onMonth={onMonth} tab={tab} onTab={onTab} />
    </QueryClientProvider>,
  );
  return { onMonth, onTab };
}
