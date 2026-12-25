import { formatAmount } from '@ab/money';
import { soldPackage } from '@ab/money/testing';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const QUOTE = WEEKLY.price_source;
const NEWER = { ...QUOTE, price: 155, afterDiscount: 155, total: 155 };
const STUDENT = { id: 'stu-1', name: 'سهيلة', code: 'AB-0183' };
const pc = t.priceVersions.priceChanged;
const posts = () =>
  mockApi
    .writes()
    .filter((r) => r.path === '/subscriptions')
    .map((r) => r.body as Record<string, unknown>);

const sell = (body: unknown) => Promise.resolve({ ...WEEKLY, ...soldPackage(body, WEEKLY) });

async function open(create: (body: unknown) => Promise<unknown>) {
  mockApi.onWrite(({ path, body }) => (path === '/subscriptions/quote' ? QUOTE : create(body)));
  const onSaved = vi.fn();
  renderWithClient(
    <CreateSubscriptionDialog student={STUDENT} onClose={vi.fn()} onSaved={onSaved} />,
  );
  const dialog = within(await screen.findByRole('dialog', { name: t.subscriptions.new }));
  await dialog.findByText(formatAmount(145));
  const save = () => fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
  return { dialog, save, onSaved };
}

describe('the price the admin saw is the price saved (docs/71 Part 4)', () => {
  afterEach(() => mockApi.reset());

  it('sends the quote shown as expectedPrice', async () => {
    const { save } = await open(sell);
    save();
    await vi.waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0]?.expectedPrice).toBe(145);
  });

  it('a typed custom price is the price: no expectedPrice goes with it', async () => {
    const { dialog, save } = await open(sell);
    fireEvent.click(dialog.getByRole('button', { name: t.paymentLinks.customAmount }));
    save();
    await vi.waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0]).not.toHaveProperty('expectedPrice');
  });

  it('409 price_changed: shows the new price, and a confirm saves at it', async () => {
    let first = true;
    const create = (body: unknown) => {
      const reply = first
        ? Promise.reject(new ApiError(409, { code: 'price_changed', quote: NEWER }))
        : sell(body);
      first = false;
      return reply;
    };
    const { dialog, save, onSaved } = await open(create);
    save();
    const alert = within(await dialog.findByRole('alert', { name: pc.title }));
    expect(alert.getByText(pc.body)).toBeTruthy();
    expect(alert.getByText(formatAmount(155))).toBeTruthy();
    fireEvent.click(alert.getByRole('button', { name: pc.confirm }));
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
    const [refused, confirmed] = posts();
    expect(confirmed?.expectedPrice).toBe(155);
    expect(confirmed?.clientRequestId).toBe(refused?.clientRequestId);
  });

  it('changing the package after a price_changed drops the old new price', async () => {
    const refusal = () => Promise.reject(new ApiError(409, { code: 'price_changed', quote: NEWER }));
    const { dialog, save } = await open(refusal);
    save();
    await dialog.findByRole('alert', { name: pc.title });
    const pkg = dialog.getByLabelText(t.subscriptions.package);
    fireEvent.change(pkg, { target: { value: 'starter' } });
    expect(dialog.queryByRole('alert', { name: pc.title })).toBeNull();
  });

  it('another refusal still reads as the save failure, not as a price change', async () => {
    const refusal = () => Promise.reject(new ApiError(409, { code: 'open_package' }));
    const { dialog, save } = await open(refusal);
    save();
    expect(await dialog.findByRole('alert')).toBeTruthy();
    expect(dialog.queryByText(pc.title)).toBeNull();
  });
});
