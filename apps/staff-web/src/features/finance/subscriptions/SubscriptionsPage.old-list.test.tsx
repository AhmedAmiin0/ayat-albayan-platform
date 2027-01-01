import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { MONEY_KEY } from './api';
import { WEEKLY } from './money-fixture';
import { SubscriptionsPage } from './SubscriptionsPage';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const PART_PAID = { ...WEEKLY, paid: 100 };
const LIST = { items: [PART_PAID], total: 1, page: 1, pageSize: 20 };
const NONE = { items: [], total: 0, page: 1, pageSize: 20 };
const reads = (path: string) => (path.startsWith('/subscriptions') ? LIST : NONE);
const offered = () =>
  [t.payments.record, t.finance.refund].filter(
    (name) => !screen.getByRole<HTMLButtonElement>('button', { name }).disabled,
  );

/** The list as it was read once, then the same read again. */
async function openAndReadAgain(read: (request: { path: string }) => unknown) {
  const client = signedIn();
  render(
    <QueryClientProvider client={client}>
      <SubscriptionsPage search={{}} onSearch={vi.fn()} onOpenStudent={vi.fn()} />
    </QueryClientProvider>,
  );
  await vi.waitFor(() => expect(offered()).toHaveLength(2));
  mockApi.onRead(read);
  await act(async () => {
    void client.invalidateQueries({ queryKey: MONEY_KEY });
    await new Promise((drawn) => setTimeout(drawn, 0));
  });
}

describe('SubscriptionsPage: no payment on an old list', () => {
  beforeEach(() => {
    mockApi.reset();
    mockApi.onRead(({ path }) => reads(path));
  });
  afterEach(() => onlineManager.setOnline(true));

  it('none is offered while the list is read again', async () => {
    await openAndReadAgain(() => new Promise<never>(() => undefined));
    expect(offered()).toEqual([]);
  });

  it('nor after it could not be read again', async () => {
    await openAndReadAgain(() => {
      throw new TypeError('network');
    });
    expect(offered()).toEqual([]);
    expect(screen.getByText(t.common.error)).toBeTruthy();
  });

  it('nor offline, and that is said', async () => {
    await openAndReadAgain(({ path }) => reads(path));
    await vi.waitFor(() => expect(offered()).toHaveLength(2));
    onlineManager.setOnline(false);
    window.dispatchEvent(new Event('visibilitychange'));
    expect(await screen.findByText(t.mobileFinance.offline)).toBeTruthy();
    expect(offered()).toEqual([]);
  });
});
