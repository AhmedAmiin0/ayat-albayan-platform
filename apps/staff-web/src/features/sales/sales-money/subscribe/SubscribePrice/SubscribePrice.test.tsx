import type { SubscriptionPricing } from '@ab/money';
import { bySend, mockCall } from '@ab/testing/mock-call';
import { renderWithClient, t } from '@ab/web-kit';
import { screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { fillText, moneySlots } from '@/features/sales/payment-links';
import { answer } from '@/features/sales/sales-money/payment-link/link.fixture';
import { useLinkPay } from '@/features/sales/sales-money/payment-link/use-link-pay';
import { SALES_QUOTE } from '@/features/sales/sales-money/sales-money-fixture';
import { SubscribePrice } from './SubscribePrice';

const apiSend = vi.fn();
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const HOUR: SubscriptionPricing = { tier: 'standard', duration: 60, discount: 0 };
const FROM = moneySlots(SALES_QUOTE.afterDiscount, SALES_QUOTE.currency);
const linkPrice = () => screen.queryByText(fillText(t.paymentLinks.referencePrice, FROM));
const transferPrice = () => screen.queryByText(t.salesMoney.priceHint);

function Priced({ pricing, online }: { pricing: SubscriptionPricing | null; online: boolean }) {
  const pay = useLinkPay({ studentId: 's-1', pricing, onCreated: vi.fn() });
  const chosen = pricing && { studentId: 's-1', pricing };
  return <SubscribePrice chosen={chosen} online={online} pay={pay} />;
}

it('a transfer shows its own price, paid online the one the link starts from', async () => {
  answer(apiSend);
  const { unmount } = renderWithClient(<Priced pricing={HOUR} online={false} />);
  await vi.waitFor(() => expect(transferPrice()).toBeTruthy());
  expect(linkPrice()).toBeNull();
  unmount();
  renderWithClient(<Priced pricing={HOUR} online />);
  await vi.waitFor(() => expect(linkPrice()).toBeTruthy());
  expect(transferPrice()).toBeNull();
});

it('without a package to price it shows nothing, either way', () => {
  const { container, unmount } = renderWithClient(<Priced pricing={null} online={false} />);
  expect(container.innerHTML).toBe('');
  unmount();
  expect(renderWithClient(<Priced pricing={null} online />).container.innerHTML).toBe('');
});
