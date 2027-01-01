import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { SubscribeOffers } from '@/features/teaching/booking/steps/review/SubscribeOffers';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const SUHAILA = { id: 's-1', name: 'سهيلة', code: 'AB-0183' };
const REEM = { id: 's-2', name: 'ريم', code: 'AB-0190' };
const forName = (name: string) => t.booking.subscribeFor.replace('{name}', name);

function renderOffers(props: Parameters<typeof SubscribeOffers>[0]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <SubscribeOffers {...props} />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  mockApi.reset('write');
  mockApi.reset('read');
});

describe('SubscribeOffers after a group lesson of two families (R-SUB-01)', () => {
  it('offers the subscription for each booked student by name, for the one clicked', async () => {
    mockApi.onWrite(async ({ path }) =>
      path === '/subscriptions/quote' ? Promise.reject(new Error('no quote')) : WEEKLY,
    );
    const onSubscribed = vi.fn();
    renderOffers({ targets: [SUHAILA, REEM], named: true, onSubscribed });
    expect(screen.getByRole('button', { name: forName('سهيلة') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: forName('ريم') }));
    const dialog = within(screen.getByRole('dialog', { name: t.subscriptions.new }));
    expect(dialog.getByText('ريم')).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(onSubscribed).toHaveBeenCalledWith(REEM));
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/subscriptions',
      body: expect.objectContaining({ studentId: 's-2' }),
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('one student keeps the plain «make the subscription» wording', () => {
    renderOffers({ targets: [SUHAILA], named: false, onSubscribed: vi.fn() });
    expect(screen.getByRole('button', { name: t.inbox.subscription.make })).toBeTruthy();
  });

  it('closing the dialog subscribes no one', () => {
    const onSubscribed = vi.fn();
    renderOffers({ targets: [SUHAILA], named: false, onSubscribed });
    fireEvent.click(screen.getByRole('button', { name: t.inbox.subscription.make }));
    fireEvent.click(screen.getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onSubscribed).not.toHaveBeenCalled();
  });

  it('offers nothing once every student is subscribed', () => {
    renderOffers({ targets: [], named: true, onSubscribed: vi.fn() });
    expect(screen.queryByRole('button')).toBeNull();
  });
});
