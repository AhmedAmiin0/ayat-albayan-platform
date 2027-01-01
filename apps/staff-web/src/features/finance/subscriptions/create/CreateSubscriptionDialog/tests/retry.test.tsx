import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { soldPackage } from '@ab/money/testing';
import { t } from '@ab/web-kit';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog/CreateSubscriptionDialog';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const posts = () =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter((c) => c[1] === '/subscriptions')
    .map((c) => c[2] as { clientRequestId: string });

describe('CreateSubscriptionDialog retries (rule 8: never two packages for one open form)', () => {
  it('a retry after a failed reply re-sends the same key, and so does a changed day (one key per open form)', async () => {
    let fail = true;
    mockApi.onWrite(async ({ path, body }) => {
      if (path === '/subscriptions/quote') return WEEKLY.price_source;
      if (fail) throw new Error('502 from the proxy, the row may exist');
      return { ...WEEKLY, ...soldPackage(body, WEEKLY) };
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CreateSubscriptionDialog
          student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }}
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />
      </QueryClientProvider>,
    );
    const dialog = await screen.findByRole('dialog', { name: t.subscriptions.new });
    const save = () => fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    save();
    await vi.waitFor(() => expect(posts()).toHaveLength(1));
    await within(dialog).findByRole('alert');
    save();
    await vi.waitFor(() => expect(posts()).toHaveLength(2));
    const [first, retry] = posts();
    expect(first?.clientRequestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(retry?.clientRequestId).toBe(first?.clientRequestId);

    fail = false;
    // a day that is never the default (today, Riyadh): a fixed date became today on 2026-11-01
    fireEvent.change(within(dialog).getByLabelText(t.subscriptions.startsOn), {
      target: { value: '2099-01-01' },
    });
    save();
    await vi.waitFor(() => expect(posts()).toHaveLength(3));
    expect(posts()[2]?.clientRequestId).toBe(first?.clientRequestId);
  });
});
