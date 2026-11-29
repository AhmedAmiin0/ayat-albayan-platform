import en from '@ab/shared/i18n/en.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { SalesSubscriptionKind } from '@ab/shared';
import { SalesSubscriptions } from '@/features/sales/sales/subscriptions/SalesSubscriptions/SalesSubscriptions';
import { mockCall } from '@ab/testing/mock-call';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({
  ...(await orig<object>()),
  locale: 'en',
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

/** The route's `kind` as local state, so the tabs swap the list as they do on /sales/subscriptions. */
function Harness() {
  const [kind, setKind] = useState<SalesSubscriptionKind>('pending');
  return <SalesSubscriptions kind={kind} onKind={setKind} />;
}

describe('SalesSubscriptions, English', () => {
  it('two separate tabs, a row and an empty confirmed list read in English', async () => {
    const row = {
      id: 'p1',
      student: { id: 's1', code: 'AB-0183', name: 'Suhaila' },
      package: '8',
      status: 'unpaid',
      starts_on: '2026-10-01',
      lessons_total: 8,
    };
    mockApi.onRead(async ({ path }) => (path.endsWith('confirmed') ? [] : [row]));
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Harness />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Suhaila')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Pending' })).toBeTruthy();
    expect(screen.getAllByText(/8 lessons/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('tab', { name: 'Confirmed' }));
    expect(await screen.findByText('No confirmed subscriptions')).toBeTruthy();
  });
});
