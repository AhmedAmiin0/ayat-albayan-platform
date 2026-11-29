import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { PAYOUT } from '@/features/finance/subscriptions/money-fixture';
import { PayoutsPage } from '@/features/finance/payouts/list/PayoutsPage/PayoutsPage';
import { mockCall } from '@ab/testing/mock-call';
import { SUMMARY } from './payouts-page-data.fixture';

export const mockApi = mockCall();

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
