import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { LINK_QUOTE } from '@/features/sales/sales-money/payment-link/link.fixture';
import { SALES_QUOTE, student } from '@/features/sales/sales-money/sales-money-fixture';
import { amountBox, create, customOn, postedTo, TRIAL } from './testing/SalesSubscribeStep.online.fixture';
import { online as openOnline } from './testing/SalesSubscribeStep.online.render-fixture';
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
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({
    permissions: [],
    can: (p: string) => p === 'subscriptions.set_start_date',
  }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const P = t.paymentLinks;
const online = () => openOnline({ read: apiFetch, write: apiSend });
const posted = (path: string) => postedTo(apiSend, path);

describe('«اشتراك جديد» → «دفع إلكتروني» (owner 2026-10-29, the Stripe test build)', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
    vi.unstubAllEnvs();
  });

  it('the calculator price is the reference; the agreed amount starts from it; the lowest allowed is said', async () => {
    await online();
    customOn();
    expect(apiSend).toHaveBeenCalledWith(
      'POST',
      '/sales/payment-links/quote',
      expect.objectContaining({ studentId: student().id }),
    );
    expect(
      screen.getByText(
        P.minAmount.replace('{amount}', String(LINK_QUOTE.min_amount)).replace('{currency}', 'ر.س'),
      ),
    ).toBeTruthy();
    expect(amountBox().value).toBe(String(SALES_QUOTE.afterDiscount));
    expect(screen.queryByText(t.salesMoney.price)).toBeNull();
  });

  it('refuses an amount below the cap or not above 0, before anything is created', async () => {
    await online();
    customOn();
    fireEvent.change(amountBox(), { target: { value: String(Number(LINK_QUOTE.min_amount) - 1) } });
    await create();
    expect(screen.getByText(P.error.discount_too_large)).toBeTruthy();
    fireEvent.change(amountBox(), { target: { value: '0' } });
    expect(screen.getByText(P.web.amountPositive)).toBeTruthy();
    expect(posted('/sales/payment-links')).toHaveLength(0);
  });

  it('refuses a third decimal the API would refuse, and reads Arabic digits', async () => {
    await online();
    customOn();
    fireEvent.change(amountBox(), { target: { value: '270.555' } });
    await create();
    expect(screen.getByText(t.payments.mobile.amountInvalid)).toBeTruthy();
    fireEvent.change(amountBox(), { target: { value: '1,500' } });
    expect(screen.getByText(t.payments.mobile.amountInvalid)).toBeTruthy();
    expect(posted('/sales/payment-links')).toHaveLength(0);
    fireEvent.change(amountBox(), { target: { value: '٢٧٠' } });
    await create();
    await screen.findByRole('dialog', { name: P.title });
    expect(posted('/sales/payment-links')[0]).toMatchObject({ amount: 270 });
  });

  it('makes the link from the step’s own fields (no package POST, no phone), then shows it to send', async () => {
    await online();
    customOn();
    fireEvent.change(amountBox(), { target: { value: '270' } });
    await create();
    const made = within(await screen.findByRole('dialog', { name: P.title }));
    expect(made.getByTestId('link-amount').textContent).toContain('270');
    expect(made.getByText('https://app.example.com/pay/tok_1')).toBeTruthy();
    const [body] = posted('/sales/payment-links');
    expect(body).toMatchObject({
      studentId: student().id,
      amount: 270,
      currency: SALES_QUOTE.currency,
      teacherId: TRIAL,
    });
    expect(body?.startsOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(typeof body?.clientRequestId).toBe('string');
    expect(body).not.toHaveProperty('phone');
    expect(posted('/sales/subscriptions')).toHaveLength(0);
  });
});
