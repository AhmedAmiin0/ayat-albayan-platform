import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { PayoutsPage } from '@/features/finance/payouts/list/PayoutsPage';
import { mockApi } from './payouts-page.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const MISSING = [{ teacher_id: 't1', display_name_ar: 'أبرار', durations: [45] }];

describe('PayoutsPage: switching month', () => {
  it('a missing-rate alert from one month never stays above another month’s table', async () => {
    mockApi.onRead(() => []);
    const client = signedIn('payouts.write');
    const page = (month: string) => (
      <QueryClientProvider client={client}>
        <PayoutsPage month={month} onMonth={vi.fn()} tab="month" onTab={vi.fn()} />
      </QueryClientProvider>
    );
    const { rerender } = render(page('2026-12'));
    expect(await screen.findByText(t.payouts.empty)).toBeTruthy();
    mockApi.onWrite(() => ({ month: '2026-12', payouts: [], missing_rates: MISSING }));
    fireEvent.click(screen.getByRole('button', { name: t.payouts.generate }));
    expect(await screen.findByRole('link', { name: t.payouts.setRate })).toBeTruthy();
    rerender(page('2026-10'));
    expect(screen.queryByRole('link', { name: t.payouts.setRate })).toBeNull();
  });
});
