import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
import { linkView } from '@/features/sales/sales/money/links/link.fixture';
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
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const label = t.paymentLinks.forPackage;

function open(sub = OPEN_SUB) {
  vi.stubEnv('VITE_FEATURE_STRIPE', '1');
  routeFetch(apiFetch, [
    ['/stripe/feature', { stripe: true }],
    ['/settings', {}],
    ['/sales/packages/', { subscriptionId: sub.id, block: null, lessons: 0 }],
  ]);
  renderWithClient(
    <SalesMoneyFlow
      start="transfer"
      students={[student({ open: [sub] })]}
      phone={PHONE}
      canSend
      onClose={closed}
    />,
  );
  return within(screen.getByRole('dialog', { name: t.salesMoney.stepTransfer }));
}

const closed = vi.fn();

describe('step 2: «رابط دفع بالبطاقة» for the unpaid package', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
    closed.mockReset();
    vi.unstubAllEnvs();
  });

  it('posts the package id and shows the sheet with «send in chat»', async () => {
    const dialog = open();
    apiSend.mockResolvedValue(linkView({ subscription_id: OPEN_SUB.id }));
    fireEvent.click(await dialog.findByRole('button', { name: label }));
    expect(await screen.findByRole('dialog', { name: t.paymentLinks.title })).toBeTruthy();
    expect(apiSend).toHaveBeenCalledWith(
      'POST',
      '/sales/payment-links',
      expect.objectContaining({
        subscriptionId: OPEN_SUB.id,
        clientRequestId: expect.any(String),
      }),
    );
    expect(screen.getByRole('button', { name: t.paymentLinks.sendInChat })).toBeTruthy();
  });

  it('the step closes when the link sheet does: the package may have been converted', async () => {
    const dialog = open();
    apiSend.mockResolvedValue(linkView({ subscription_id: OPEN_SUB.id }));
    fireEvent.click(await dialog.findByRole('button', { name: label }));
    await screen.findByRole('dialog', { name: t.paymentLinks.title });
    expect(closed).not.toHaveBeenCalled();
    const sheet = within(screen.getByRole('dialog', { name: t.paymentLinks.title }));
    fireEvent.click(sheet.getByRole('button', { name: t.common.close }));
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('not offered once a part is paid', async () => {
    const dialog = open({ ...OPEN_SUB, paid: 50, due: 240 });
    expect(dialog.getByRole('button', { name: t.salesMoney.saveTransfer })).toBeTruthy();
    expect(dialog.queryByRole('button', { name: label })).toBeNull();
  });
});
