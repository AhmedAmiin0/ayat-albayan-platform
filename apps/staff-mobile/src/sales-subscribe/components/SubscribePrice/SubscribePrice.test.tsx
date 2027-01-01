import type { SubscriptionPricing } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react-native';
import { useSalesQuote } from '@/sales-subscribe/hooks/use-sales-subscribe';
import { referenceLine } from '@/sales-subscribe/payment-link/link-text';
import { useLinkPay } from '@/sales-subscribe/payment-link/use-link-pay';
import { KID, PHONE, salesQuote } from '@/sales-subscribe/testing/fixtures';
import { linkQuote } from '@/sales-subscribe/testing/link-fixtures';
import { useCustomPrice } from '@/subscribe';
import { renderWithQuery } from '@/test/query';
import { SubscribePrice } from './SubscribePrice';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSONS: SubscriptionPricing = { tier: 'standard', duration: 45, discount: 0 };

function Priced({ pricing, online }: { pricing: SubscriptionPricing | null; online: boolean }) {
  const quote = useSalesQuote(KID, pricing);
  const pay = useLinkPay({ studentId: KID, pricing, phone: PHONE });
  const custom = useCustomPrice(quote.data);
  return (
    <SubscribePrice pricing={pricing} online={online} pay={pay} quote={quote} custom={custom} />
  );
}

beforeEach(() => {
  mockApi.onWrite(
    byPath((path: string) => (path.includes('payment-links') ? linkQuote() : salesQuote)),
  );
});
afterEach(() => mockApi.clear());

test('a transfer shows the package price and no link price', async () => {
  await renderWithQuery(<Priced pricing={LESSONS} online={false} />);
  expect(await screen.findByText(t.salesMoney.priceHint)).toBeTruthy();
  expect(screen.queryByText(referenceLine(180, 'SAR'))).toBeNull();
});

test('paid online shows the price the link starts from', async () => {
  await renderWithQuery(<Priced pricing={LESSONS} online />);
  expect(await screen.findByText(referenceLine(180, 'SAR'))).toBeTruthy();
  expect(screen.queryByText(t.salesMoney.price)).toBeNull();
});

test('without a chosen length no price is shown or waited for, either way', async () => {
  const { rerender } = await renderWithQuery(<Priced pricing={null} online={false} />);
  expect(screen.toJSON()).toBeNull();
  await rerender(<Priced pricing={null} online />);
  expect(screen.toJSON()).toBeNull();
});
