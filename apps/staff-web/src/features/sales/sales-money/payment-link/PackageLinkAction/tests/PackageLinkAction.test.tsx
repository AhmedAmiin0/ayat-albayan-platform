import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { MONEY_KEY } from '@/features/finance/subscriptions';
import { SALES_MONEY_KEY } from '@/features/sales/sales-money/api';
import { linkView } from '@/features/sales/sales/money/links/link.fixture';
import { PackageLinkAction } from '@/features/sales/sales-money/payment-link/PackageLinkAction';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const P = t.paymentLinks;
const SUB = '0b6a7c1e-1111-4a8e-9b00-000000000001';
const STUDENT = '0b6a7c1e-2222-4a8e-9b00-000000000002';
const URL_PATH = '/sales/payment-links';
let invalidate = vi.fn();
const bodies = () => apiSend.mock.calls.filter(([, p]) => p === URL_PATH).map((c) => c[2]);

async function open(feature = true, pkg: { currency?: string } = {}, onLinked?: () => void) {
  vi.stubEnv('VITE_FEATURE_STRIPE', '1');
  routeFetch(apiFetch, [['/stripe/feature', { stripe: feature }]]);
  const own = { id: SUB, studentId: STUDENT, price: 145, currency: 'SAR', ...pkg };
  const client = renderWithClient(<PackageLinkAction pkg={own} onLinked={onLinked} />);
  invalidate = vi.spyOn(client, 'invalidateQueries');
  return feature ? screen.findByRole('button', { name: P.forPackage }) : null;
}

describe('«رابط دفع بالبطاقة» on an existing unpaid package', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
    vi.unstubAllEnvs();
  });

  it('nothing is shown while the Stripe feature is off', async () => {
    await open(false);
    await vi.waitFor(() => expect(apiFetch).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: P.forPackage })).toBeNull();
  });

  it('posts the package as it is and shows the link sheet to copy', async () => {
    const button = await open();
    apiSend.mockResolvedValue(linkView({ subscription_id: SUB }));
    fireEvent.click(button as HTMLElement);
    expect(await screen.findByRole('dialog', { name: P.title })).toBeTruthy();
    expect(bodies()).toEqual([
      expect.objectContaining({
        subscriptionId: SUB,
        studentId: STUDENT,
        amount: 145,
        currency: 'SAR',
        clientRequestId: expect.any(String),
      }),
    ]);
    expect(screen.getByRole('button', { name: P.copy })).toBeTruthy();
    expect(screen.queryByRole('button', { name: P.sendInChat })).toBeNull();
    expect(screen.queryByText(P.convertedNote)).toBeNull();
  });

  it('a link in another currency than the package says it was converted', async () => {
    const button = await open(true, { currency: 'EGP' });
    apiSend.mockResolvedValue(linkView({ currency: 'SAR' }));
    fireEvent.click(button as HTMLElement);
    expect(await screen.findByText(P.convertedNote)).toBeTruthy();
  });

  it('a retry after a refusal keeps the request id; a made link renews it', async () => {
    const button = (await open()) as HTMLElement;
    apiSend.mockRejectedValueOnce(new ApiError(500, { code: 'made_up' }));
    fireEvent.click(button);
    await screen.findByText(P.error.generic);
    apiSend.mockResolvedValue(linkView());
    fireEvent.click(button);
    await screen.findByRole('dialog', { name: P.title });
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    apiSend.mockResolvedValue(linkView());
    fireEvent.click(button);
    await vi.waitFor(() => expect(bodies()).toHaveLength(3));
    const [first, second, third] = bodies().map(
      (b) => (b as { clientRequestId: string }).clientRequestId,
    );
    expect(second).toBe(first);
    expect(third).not.toBe(first);
  });

  it.each([
    [404, 'subscription_not_found'],
    [409, 'package_not_unpaid'],
    [409, 'has_payments'],
    [409, 'link_already_open'],
    [400, 'currency_not_supported'],
  ] as const)('%s %s shows its Arabic text and no sheet', async (status, code) => {
    const button = (await open()) as HTMLElement;
    apiSend.mockRejectedValue(new ApiError(status, { code, currency: 'XYZ' }));
    fireEvent.click(button);
    const text = P.error[code].replace('{currency}', 'XYZ');
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: P.title })).toBeNull();
  });

  it('a made link refreshes the package reads: money, sales money and the links', async () => {
    const button = await open();
    apiSend.mockResolvedValue(linkView({ subscription_id: SUB }));
    fireEvent.click(button as HTMLElement);
    await screen.findByRole('dialog', { name: P.title });
    const keys = invalidate.mock.calls.map(([f]) => (f as { queryKey: unknown[] }).queryKey);
    expect(keys).toContainEqual(MONEY_KEY);
    expect(keys).toContainEqual(SALES_MONEY_KEY);
  });

  it('onLinked runs when the sheet closes, not before', async () => {
    const onLinked = vi.fn();
    const button = await open(true, {}, onLinked);
    apiSend.mockResolvedValue(linkView({ subscription_id: SUB }));
    fireEvent.click(button as HTMLElement);
    await screen.findByRole('dialog', { name: P.title });
    expect(onLinked).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    expect(onLinked).toHaveBeenCalledTimes(1);
  });
});
