import type { MyEarnings as Earnings } from '@ab/money';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MyEarnings } from '@/features/sales/sales/teachers/MyEarnings/MyEarnings';
import { mockCall } from '@ab/testing/mock-call';

export const mockApi = mockCall();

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
